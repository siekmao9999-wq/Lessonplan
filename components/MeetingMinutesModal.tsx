'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Printer,
  Download,
  Copy,
  Check,
  Calendar,
  Users,
  FileText,
  FileCheck,
  ShieldCheck,
  Sparkles,
  School,
  Edit3,
  Plus,
  Trash2,
  Image as ImageIcon,
  Upload,
  Eye,
  RotateCcw,
  Save,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Info,
  Maximize2,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { toKhmerNum } from './SchoolDashboardView';
import {
  calculateKhmerLunarDate,
  calculateKhmerSolarDate,
  getKhmerMeetingDateNarrative,
} from '@/lib/khmer-calendar';
import {
  ParentsMeetingData,
  INITIAL_PARENTS_MEETING,
} from '@/lib/parents-meeting-types';
import {
  generateParentsMeetingWordHtml,
  generateParentsMeetingPlainText,
} from '@/lib/parents-meeting-doc';
import { WORD_HTML_NO_PROOF_CSS, WORD_HTML_PROOFING_XML } from '@/lib/docx-proofing';
import { ParentsMeetingView } from './ParentsMeetingView';

export type MeetingType = 'technical' | 'monthly' | 'parents' | 'discipline';

export interface TechAttendee {
  id: string;
  no: string;
  name: string;
  role: string;
}

export interface TechExamAssignment {
  id: string;
  grade: string;
  assignees: string;
}

export interface TechProgressItem {
  id: string;
  grade: string;
  percent: number;
  text: string;
}

export interface TechMeetingPhoto {
  id: string;
  title: string;
  caption: string;
  url: string;
  objectPosition?: string;
}

export interface TechnicalMeetingData {
  schoolName: string;
  schoolLocation: string;
  academicYear: string;
  month: string;
  dayOfWeek: string;
  dateInWords: string;
  dateNumeric: string;
  yearNumeric: string;
  timeStr: string;
  endTimeStr: string;
  room: string;
  chairpersonName: string;
  chairpersonRole: string;
  subject: string;
  docRefNumber: string;
  attendees: TechAttendee[];
  agenda: string[];
  section1ExamAssignments: TechExamAssignment[];
  section2SelfStudyAppText: string;
  section3JulyStandardTestAssignments: TechExamAssignment[];
  syllabusProgress: TechProgressItem[];
  extraResolutions: string[];
  futurePlans: string[];
  photos: TechMeetingPhoto[];
  closingText: string;
  lunarDate: string;
  solarDate: string;
  principalRole: string;
  principalTitle: string;
  chairpersonSignTitle: string;
  chairpersonSignName: string;
  recorderSignTitle: string;
  recorderSignName: string;
}

export const INITIAL_SKUN_TECHNICAL_MEETING: TechnicalMeetingData = {
  schoolName: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
  schoolLocation: 'ស្គន់',
  academicYear: 'ឆ្នាំពីរពាន់ម្ភៃប្រាំមួយ',
  month: 'មិថុនា',
  dayOfWeek: 'ថ្ងៃ អង្គារ',
  dateInWords: 'ទីសាមសិប',
  dateNumeric: '៣០',
  yearNumeric: '២០២៦',
  timeStr: 'វេលាម៉ោង ម៉ោងមួយសូន្យសូន្យនាទី រសៀល',
  endTimeStr: 'ម៉ោងពីរនិងសាមសិបនាទី រសៀល',
  room: 'នៅថ្នាក់ទី១០E នៃវិទ្យាល័យ ហ៊ុន សែន ស្គន់',
  chairpersonName: 'លោក ទូច យីម',
  chairpersonRole: 'ប្រធានក្រុមបច្ចេកទេស មុខវិជ្ជា គណិតវិទ្យា',
  subject: 'គណិតវិទ្យា',
  docRefNumber: '',
  attendees: [
    { id: 'att-1', no: '១', name: 'លោក ទូច យីម', role: 'ជាប្រធានក្រុមបច្ចេកទេស' },
    { id: 'att-2', no: '២', name: 'លោក ឡុង គឹមឡេង', role: 'ជាអនុប្រធានក្រុមបច្ចេកទេស' },
    { id: 'att-3', no: '៣', name: 'លោក សៀក ម៉ៅ', role: 'ជាសមាជិកក្រុមបច្ចេកទេស' },
    { id: 'att-4', no: '៤', name: 'លោក ញាន ថាវី', role: 'ជាសមាជិកក្រុមបច្ចេកទេស' },
    { id: 'att-5', no: '៥', name: 'លោក អ៊ុម សុផល', role: 'ជាសមាជិកក្រុមបច្ចេកទេស' },
    { id: 'att-6', no: '៦', name: 'លោក លឹម សូហាក់', role: 'ជាសមាជិកក្រុមបច្ចេកទេស' },
    { id: 'att-7', no: '៧', name: 'លោក ទី ប៊ុនណាត', role: 'ជាសមាជិកក្រុមបច្ចេកទេស' },
    { id: 'att-8', no: '៨', name: 'លោក ពិន ប៉ូរ៉េ', role: 'ជាសមាជិកក្រុមបច្ចេកទេស' },
    { id: 'att-9', no: '៩', name: 'លោក អុន សុខលី', role: 'ជាសមាជិកក្រុមបច្ចេកទេស' },
    { id: 'att-10', no: '១០', name: 'លោក ថន ថា', role: 'ជាសមាជិកក្រុមបច្ចេកទេស' },
    { id: 'att-11', no: '១១', name: 'លោក ថូ ប៊ុនហ៊ីន', role: 'ជាសមាជិកក្រុមបច្ចេកទេស' },
    { id: 'att-12', no: '១២', name: 'លោក ស្រូ វណ្ណា', role: 'ជាសមាជិកក្រុមបច្ចេកទេស' },
    { id: 'att-13', no: '១៣', name: 'លោក ដុត លី', role: 'ជាសមាជិកក្រុមបច្ចេកទេស' },
    { id: 'att-14', no: '១៤', name: 'លោក ចន ដេល្លា', role: 'ជាសមាជិកក្រុមបច្ចេកទេស' },
  ],
  agenda: [
    '១. ត្រួតពិនិត្យកម្មវិធីសិក្សា (ឆមាសលើកទី២)',
    '២. ប្រឡងឆមាសទី២ ( PISA )',
    '៣. ជួយសិស្សរៀនយឺត',
    '៤. បញ្ហាប្រឈម',
    '៥. ផ្សេងៗ',
  ],
  section1ExamAssignments: [
    { id: 'exam-1', grade: 'ថ្នាក់ទី៧', assignees: 'កាត់តែងវិញ្ញាសាដោយលោកគ្រូ ថន ថា  ថូ ប៊ុនហ៊ីន' },
    { id: 'exam-2', grade: 'ថ្នាក់ទី៨', assignees: 'កាត់តែងវិញ្ញាសាដោយលោកគ្រូ ដុត លី  ស្រូ វណ្ណា  ចន ដេល្លា' },
    { id: 'exam-3', grade: 'ថ្នាក់ទី៩', assignees: 'កាត់តែងវិញ្ញាសាដោយលោកគ្រូ ពិន ប៉ូរ៉េ  ទី ប៊ុនណាត' },
    { id: 'exam-4', grade: 'ថ្នាក់ទី១០', assignees: 'ដោយលោកគ្រូ ឡុង គឹមឡេង  អុន សុខលី' },
    { id: 'exam-5', grade: 'ថ្នាក់ទី១១', assignees: 'ដោយ លោកគ្រូ អ៊ុម សុផល  លឹម សូហាក់' },
    { id: 'exam-6', grade: 'ថ្នាក់ទី១២ (វិទ្យាសាស្ត្រសង្គម)', assignees: 'ដោយ លោកគ្រូ សៀក ម៉ៅ  ញាន ថាវី' },
    { id: 'exam-7', grade: 'ថ្នាក់ទី១២ (វិទ្យាសាស្ត្រ)', assignees: 'ដោយ លោកគ្រូ ទូច យីម' },
  ],
  section2SelfStudyAppText:
    'សមាជិកបច្ចេកទេសទាំងអស់ពិភាក្សាគ្នាក្នុងការបំពេញគ្នាតាមថ្នាក់នីមួយៗ និងណែនាំសិស្សរៀនបន្ថែមតាម youtube ; app គណិតវិទ្យាដោយខ្លួនឯង នៅក្នុងខែ កក្កដា ឲ្យមានប្រសិទ្ធភាព ។',
  section3JulyStandardTestAssignments: [
    { id: 'jul-1', grade: 'ថ្នាក់ទី៧', assignees: 'កាត់តែងវិញ្ញាសាដោយលោកគ្រូ ថន ថា  ថូ ប៊ុនហ៊ីន' },
    { id: 'jul-2', grade: 'ថ្នាក់ទី៨', assignees: 'កាត់តែងវិញ្ញាសាដោយលោកគ្រូ ដុត លី  ស្រូ វណ្ណា  ចន ដេល្លា' },
    { id: 'jul-3', grade: 'ថ្នាក់ទី១០', assignees: 'ដោយលោកគ្រូ ឡុង គឹមឡេង  អុន សុខលី' },
    { id: 'jul-4', grade: 'ថ្នាក់ទី១១', assignees: 'ដោយ លោកគ្រូ អ៊ុម សុផល  លឹម សូហាក់' },
  ],
  syllabusProgress: [
    { id: 'prog-7', grade: 'ថ្នាក់ទី៧', percent: 90, text: 'ថ្នាក់ទី៧បង្រៀនបាន ៩០ ភាគរយ' },
    { id: 'prog-8', grade: 'ថ្នាក់ទី៨', percent: 95, text: 'ថ្នាក់ទី៨បង្រៀនបាន ៩៥ ភាគរយ' },
    { id: 'prog-9', grade: 'ថ្នាក់ទី៩', percent: 100, text: 'ថ្នាក់ទី៩បង្រៀនបាន ១០០ ភាគរយ' },
    { id: 'prog-10', grade: 'ថ្នាក់ទី១០', percent: 88, text: 'ថ្នាក់ទី១០បង្រៀនបាន ៨៨ ភាគរយ' },
    { id: 'prog-11', grade: 'ថ្នាក់ទី១១', percent: 88, text: 'ថ្នាក់ទី១១បង្រៀនបាន ៨៨ ភាគរយ' },
    { id: 'prog-12', grade: 'ថ្នាក់ទី១២', percent: 100, text: 'ថ្នាក់ទី១២បង្រៀនបាន ១០០ ភាគរយ' },
  ],
  extraResolutions: [],
  futurePlans: [
    'កាត់តែងវិញ្ញាសា ប្រឡងប្រចាំខែ បន្ទាប់',
    'ពិភាក្សាលើចំណុចមេរៀនពិបាកៗ',
    'កាត់តែងវិញ្ញាសាឆមាស',
    'ជួយសិស្សរៀនខ្សោយ',
    'បង្រៀនបំប៉នបន្ថែមលើថ្នាក់ទី១២',
    'ជួយពង្រឹងលើវិន័យសិស្សគ្រប់កម្រិតថ្នាក់',
  ],
  photos: [
    {
      id: 'photo-1',
      title: 'រូបភាពទី១',
      caption: 'សមាជិកក្រុមបច្ចេកទេសគណិតវិទ្យាពិភាក្សា និងកាត់តែងវិញ្ញាសាប្រឡង',
      url: '/assets/aistudio/image_f13f2e4f.png',
      objectPosition: '20% 12%',
    },
    {
      id: 'photo-2',
      title: 'រូបភាពទី២',
      caption: 'ដំណើរការពិភាក្សាលើខ្លឹមសារមេរៀន និងកម្មវិធីសិក្សាឆមាសទី២',
      url: '/assets/aistudio/image_f13f2e4f.png',
      objectPosition: '80% 12%',
    },
    {
      id: 'photo-3',
      title: 'រូបភាពទី៣',
      caption: 'ការបែងចែកការងារ និងទំនួលខុសត្រូវតាមកម្រិតថ្នាក់ទី៧ ដល់ ទី១២',
      url: '/assets/aistudio/image_f13f2e4f.png',
      objectPosition: '20% 36%',
    },
    {
      id: 'photo-4',
      title: 'រូបភាពទី៤',
      caption: 'ការបូកសរុបលទ្ធផល និងការវាយតម្លៃភាគរយមេរៀនក្នុងបន្ទប់ប្រជុំ',
      url: '/assets/aistudio/image_f13f2e4f.png',
      objectPosition: '80% 36%',
    },
  ],
  closingText:
    'ជាទីបញ្ចប់ អង្គប្រជុំក៏សម្រេចឯកភាពគ្នាតាមការប្រជុំខាងលើ ហើយអង្គប្រជុំក៏បានបញ្ចប់នៅវេលាម៉ោងពីរនិងសាមសិបនាទី រសៀល នាថ្ងៃ ខែ ឆ្នាំដដែល ប្រកបដោយបរិយាកាសសប្បាយ រីករាយ ស្និទ្ធស្នាល និងយកចិត្តទុកដាក់ ។',
  lunarDate: 'ថ្ងៃអង្គារ ១រោច ខែ បឋមាសាឍ ឆ្នាំម្សាញ់ សប្តស័ក ព.ស ២៥៧០',
  solarDate: 'ស្គន់ ថ្ងៃទី៣០ខែ មិថុនា ឆ្នាំ២០២៦',
  principalRole: 'បានឃើញ និងឯកភាព',
  principalTitle: 'នាយកសាលា',
  chairpersonSignTitle: 'ប្រធានអង្គប្រជុំ',
  chairpersonSignName: 'លោកគ្រូ ទូច យីម',
  recorderSignTitle: 'អ្នកកត់ត្រា',
  recorderSignName: 'លោកគ្រូ សៀក ម៉ៅ',
};

// Reusable SVG Seal Logo of Hun Sen Skun High School
export function HunSenSkunLogo({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Outer ring */}
      <circle cx="50" cy="50" r="47" stroke="#1e3a8a" strokeWidth="2.5" fill="#ffffff" />
      <circle cx="50" cy="50" r="43" stroke="#b45309" strokeWidth="1" strokeDasharray="2 1" />
      <circle cx="50" cy="50" r="39" stroke="#1e3a8a" strokeWidth="1.5" fill="#f8fafc" />

      {/* Curved text path */}
      <path id="textCircleTop" d="M 17,50 A 33,33 0 1,1 83,50" fill="none" />
      <path id="textCircleBottom" d="M 83,50 A 33,33 0 0,1 17,50" fill="none" />

      <text fontSize="6.5" fontWeight="bold" fill="#1e3a8a" textAnchor="middle">
        <textPath href="#textCircleTop" startOffset="50%">
          វិទ្យាល័យ ហ៊ុន សែន ស្គន់
        </textPath>
      </text>

      <text fontSize="4.6" fontWeight="bold" fill="#b45309" textAnchor="middle">
        <textPath href="#textCircleBottom" startOffset="50%">
          ★ HUN SEN SKUN HIGH SCHOOL ★
        </textPath>
      </text>

      {/* Lotus base */}
      <path
        d="M36 67 C42 63, 50 64, 50 64 C50 64, 58 63, 64 67 C60 70, 40 70, 36 67 Z"
        fill="#dc2626"
        stroke="#991b1b"
        strokeWidth="0.5"
      />
      <path
        d="M32 66 C38 60, 47 62, 50 63 C53 62, 62 60, 68 66 C65 67, 35 67, 32 66 Z"
        fill="#f59e0b"
      />

      {/* Open Book */}
      <path
        d="M34 58 C42 56, 49 57, 50 60 C51 57, 58 56, 66 58 L65 64 C58 62, 51 63, 50 65 C49 63, 42 62, 35 64 Z"
        fill="#ffffff"
        stroke="#1e3a8a"
        strokeWidth="0.8"
      />
      <path d="M50 60 L50 65" stroke="#1e3a8a" strokeWidth="0.8" />
      {/* Book lines */}
      <line x1="38" y1="59.5" x2="47" y2="60.5" stroke="#64748b" strokeWidth="0.5" />
      <line x1="38" y1="61.5" x2="47" y2="62.5" stroke="#64748b" strokeWidth="0.5" />
      <line x1="53" y1="60.5" x2="62" y2="59.5" stroke="#64748b" strokeWidth="0.5" />
      <line x1="53" y1="62.5" x2="62" y2="61.5" stroke="#64748b" strokeWidth="0.5" />

      {/* Candle / Torch of Wisdom */}
      <rect x="48.5" y="47" width="3" height="11" rx="0.5" fill="#facc15" stroke="#ca8a04" strokeWidth="0.4" />
      {/* Flame */}
      <path
        d="M50 36 C52.5 40, 54 43, 52 46 C50 48, 47 46, 48 43 C49 40, 49 37, 50 36 Z"
        fill="#ef4444"
      />
      <path
        d="M50 39 C51.2 41, 52 43, 51 45 C50 46, 48.5 45, 49 43 C49.5 41, 49.5 39.5, 50 39 Z"
        fill="#fbbf24"
      />

      {/* Rays */}
      <circle cx="50" cy="43" r="14" stroke="#f59e0b" strokeWidth="0.6" strokeDasharray="1 3" />
    </svg>
  );
}

// Traditional Khmer Decorative Flourish Line for Ministry / Royal Header
export function KhmerHeaderDivider() {
  return (
    <div className="flex items-center justify-center gap-1.5 my-1 text-slate-700 dark:text-slate-300">
      <span className="w-10 sm:w-16 h-px bg-slate-400 dark:bg-slate-600" />
      <span className="font-moul text-xs sm:text-sm tracking-wider select-none">
        ៚ ——— ៚
      </span>
      <span className="w-10 sm:w-16 h-px bg-slate-400 dark:bg-slate-600" />
    </div>
  );
}

interface MeetingMinutesModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: MeetingType;
  schoolName?: string;
}

export function MeetingMinutesModal({
  isOpen,
  onClose,
  initialType = 'technical',
  schoolName = 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
}: MeetingMinutesModalProps) {
  const [userSelectedType, setUserSelectedType] = useState<MeetingType | null>(null);
  const activeType = userSelectedType ?? initialType;
  const [copied, setCopied] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Mode: Preview (Official A4 Sheet) vs Edit (Interactive Form Editor)
  const [isEditingMode, setIsEditingMode] = useState<boolean>(false);

  // Reference Original Document Images Viewer Modal
  const [showOriginalRefModal, setShowOriginalRefModal] = useState<boolean>(false);
  const [activeRefImageIndex, setActiveRefImageIndex] = useState<number>(0);

  // Technical Meeting State (Initialized with Skun High School Math Technical Meeting from user photos)
  const [techData, setTechData] = useState<TechnicalMeetingData>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('krouplan_skun_tech_minutes');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.attendees && parsed.section1ExamAssignments) {
            return parsed;
          }
        }
      } catch {
        // fallback to default
      }
    }
    return INITIAL_SKUN_TECHNICAL_MEETING;
  });

  // Parents Meeting State (Initialized with 4-page PDF document template)
  const [parentsData, setParentsData] = useState<ParentsMeetingData>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('krouplan_parents_meeting_minutes');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.actionItems && parsed.parentQuestions) {
            return parsed;
          }
        }
      } catch {
        // fallback
      }
    }
    return INITIAL_PARENTS_MEETING;
  });

  // Photo Upload File Input Ref & Multi-Target state
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [uploadingTarget, setUploadingTarget] = useState<{
    type: 'technical' | 'parents';
    index: number;
  } | null>(null);

  // Sync state changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('krouplan_skun_tech_minutes', JSON.stringify(techData));
    } catch {
      // ignore
    }
  }, [techData]);

  useEffect(() => {
    try {
      localStorage.setItem('krouplan_parents_meeting_minutes', JSON.stringify(parentsData));
    } catch {
      // ignore
    }
  }, [parentsData]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Auto-fill dates handler (Khmer Lunar & Solar Calendar)
  const handleAutoFillDates = (selectedDate: Date = new Date(), syncNarrative = false) => {
    const lunar = calculateKhmerLunarDate(selectedDate);
    const solar = calculateKhmerSolarDate(selectedDate, techData.schoolLocation || 'ស្គន់');

    if (syncNarrative) {
      const narrative = getKhmerMeetingDateNarrative(selectedDate);
      setTechData((prev) => ({
        ...prev,
        lunarDate: lunar,
        solarDate: solar,
        academicYear: narrative.yearInWords,
        month: narrative.monthName,
        dayOfWeek: narrative.dayName,
        dateInWords: narrative.dateInWords,
        dateNumeric: narrative.dateNumeric,
        yearNumeric: narrative.yearNumeric,
      }));
      showToast('🎉 បានដាក់កាលបរិច្ឆេទចន្ទគតិ-សុរិយគតិ និងសមកាលកម្មកថាខណ្ឌបើកប្រជុំស្វ័យប្រវត្តិ!');
    } else {
      setTechData((prev) => ({
        ...prev,
        lunarDate: lunar,
        solarDate: solar,
      }));
      showToast('🎉 បានដាក់កាលបរិច្ឆេទចន្ទគតិ និងសុរិយគតិស្វ័យប្រវត្តិ!');
    }
  };

  if (!isOpen) return null;

  // Handle Photo Upload
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadingTarget) return;

    const { type, index } = uploadingTarget;

    const reader = new FileReader();
    reader.onload = () => {
      const resultStr = reader.result as string;

      if (type === 'technical') {
        const updatedPhotos = [...techData.photos];
        if (updatedPhotos[index]) {
          updatedPhotos[index] = {
            ...updatedPhotos[index],
            url: resultStr,
            objectPosition: 'center',
          };
          setTechData({ ...techData, photos: updatedPhotos });
          showToast(`🎉 បានបញ្ចូលរូបថតទី ${toKhmerNum(index + 1)} ជោគជ័យ!`);
        }
      } else if (type === 'parents') {
        const updatedPhotos = [...parentsData.photos];
        if (updatedPhotos[index]) {
          updatedPhotos[index] = {
            ...updatedPhotos[index],
            url: resultStr,
            objectPosition: 'center',
          };
          setParentsData({ ...parentsData, photos: updatedPhotos });
          showToast(`🎉 បានបញ្ចូលរូបថតទី ${toKhmerNum(index + 1)} ប្រជុំអាណាព្យាបាលជោគជ័យ!`);
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Add a new empty photo slot for technical
  const handleAddPhotoSlot = () => {
    const newIdx = techData.photos.length + 1;
    const newSlot: TechMeetingPhoto = {
      id: `photo-${Date.now()}`,
      title: `រូបភាពទី${toKhmerNum(newIdx)}`,
      caption: `រូបភាពសកម្មភាពប្រជុំទី ${toKhmerNum(newIdx)}`,
      url: '/assets/aistudio/image_f13f2e4f.png',
      objectPosition: 'center',
    };
    setTechData({ ...techData, photos: [...techData.photos, newSlot] });
    showToast(`បានបន្ថែមប្រអប់រូបថតទី ${toKhmerNum(newIdx)}`);
  };

  // Remove photo slot for technical
  const handleRemovePhoto = (index: number) => {
    if (techData.photos.length <= 1) {
      showToast('⚠️ ត្រូវរក្សាទុកយ៉ាងហោចណាស់រូបថតចំនួន ១');
      return;
    }
    const updated = techData.photos.filter((_, i) => i !== index);
    setTechData({ ...techData, photos: updated });
    showToast('បានលុបរូបថតចេញ');
  };

  // Reset to original Skun template
  const handleResetToDefault = () => {
    if (confirm('តើអ្នកពិតជាចង់កំណត់ទម្រង់កំណត់ហេតុប្រជុំបច្ចេកទេសទៅជាគំរូដើមរបស់វិទ្យាល័យ ហ៊ុន សែន ស្គន់ វិញមែនទេ?')) {
      setTechData(INITIAL_SKUN_TECHNICAL_MEETING);
      try {
        localStorage.removeItem('krouplan_skun_tech_minutes');
      } catch {
        // ignore
      }
      showToast('🎉 បានស្ដារគំរូដើមវិទ្យាល័យ ហ៊ុន សែន ស្គន់ ជោគជ័យ!');
    }
  };

  // Reset Parents meeting to original 4-page PDF template
  const handleResetParentsToDefault = () => {
    if (confirm('តើអ្នកពិតជាចង់កំណត់ទម្រង់កំណត់ហេតុប្រជុំអាណាព្យាបាលទៅជាគំរូដើមតាម PDF វិញមែនទេ?')) {
      setParentsData(INITIAL_PARENTS_MEETING);
      try {
        localStorage.removeItem('krouplan_parents_meeting_minutes');
      } catch {
        // ignore
      }
      showToast('🎉 បានស្ដារគំរូដើមប្រជុំអាណាព្យាបាលតាម PDF ជោគជ័យ!');
    }
  };

  // Copy Full Text
  const handleCopyText = () => {
    if (activeType === 'parents') {
      const text = generateParentsMeetingPlainText(parentsData);
      navigator.clipboard.writeText(text);
      setCopied(true);
      showToast('🎉 បានចម្លងអត្ថបទកំណត់ហេតុប្រជុំអាណាព្យាបាលជោគជ័យ!');
      setTimeout(() => setCopied(false), 2000);
      return;
    }

    let text = `ព្រះរាជាណាចក្រកម្ពុជា\nជាតិ សាសនា ព្រះមហាក្សត្រ\n\n${techData.schoolName}\n\n`;
    text += `${techData.academicYear}ខែ ${techData.month} ${techData.dayOfWeek} ${techData.dateInWords} ${techData.timeStr} ${techData.room} មានបើកកិច្ចប្រជុំបច្ចេកទេសប្រចាំខែ ${techData.month} ក្រោមអធិបតីភាព${techData.chairpersonName} ${techData.chairpersonRole}។\n\n`;

    text += `សមាសភាពចូលរួម៖\n`;
    techData.attendees.forEach((att, idx) => {
      text += `${toKhmerNum(idx + 1)}. ${att.name}\t\t${att.role}\n`;
    });

    text += `\nរបៀបវារៈ៖\n`;
    techData.agenda.forEach((ag) => {
      text += `${ag}\n`;
    });

    text += `\nដំណោះស្រាយ៖\n`;
    text += `១. សមាជិកក្រុមបច្ចេកទេសទាំងអស់ពិភាក្សាគ្នាក្នុងការកាត់តែងវិញ្ញាសាការត្រួតពិនិត្យស្តង់ដា និង ការធ្វើប័ណ្ណសំណួរ សម្រាប់ការប្រឡងប្រចាំខែ${techData.month} ទាំង ៦ កម្រិតថ្នាក់ដោយ៖\n`;
    techData.section1ExamAssignments.forEach((item) => {
      text += `   > ${item.grade} ${item.assignees}\n`;
    });

    text += `\n២. ${techData.section2SelfStudyAppText}\n`;

    text += `\n៣. សមាជិកបច្ចេកទេសពិភាក្សា និងសហការគ្នាបំពេញទៅលើបណ្ណសំណួរ តេស្តស្ដង់ដាដែលនិងត្រូវប្រឡងប្រចាំខែ កក្កដា ខាងមុខដោយ៖\n`;
    techData.section3JulyStandardTestAssignments.forEach((item) => {
      text += `   > ${item.grade} ${item.assignees}\n`;
    });

    text += `\n៤. សមាជិកបច្ចេកទេសពិភាក្សា និងសហការគ្នាទៅលើភាគរយមេរៀន៖\n`;
    techData.syllabusProgress.forEach((p) => {
      text += `   • ${p.text}\n`;
    });

    text += `\n៦. ផែនការបន្ត៖\n`;
    techData.futurePlans.forEach((plan) => {
      text += `   • ${plan}\n`;
    });

    text += `\n៧. កម្រងរូបភាពប្រជុំបច្ចេកទេស (មានចំនួន ${toKhmerNum(techData.photos.length)} សន្លឹក)\n`;

    text += `\n${techData.closingText}\n\n`;
    text += `${techData.lunarDate}\n`;
    text += `${techData.solarDate}\n\n`;
    text += `${techData.principalRole}\t\t\t${techData.chairpersonSignTitle}\t\t\t${techData.recorderSignTitle}\n`;
    text += `${techData.principalTitle}\t\t\t${techData.chairpersonSignName}\t\t\t${techData.recorderSignName}\n`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    showToast('បានចម្លងអត្ថបទកំណត់ហេតុទាំងមូលជោគជ័យ!');
    setTimeout(() => setCopied(false), 2000);
  };

  // Print Action
  const handlePrint = () => {
    window.print();
  };

  // Download Word (.doc)
  const handleDownloadWord = () => {
    if (activeType === 'parents') {
      const htmlContent = generateParentsMeetingWordHtml(parentsData);
      const blob = new Blob(['\ufeff', htmlContent], {
        type: 'application/msword',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `កំណត់ហេតុនៃកិច្ចប្រជុំអាណាព្យាបាលសិស្ស_វិទ្យាល័យហ៊ុនសែនស្គន់.doc`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('🎉 បានទាញយកឯកសារ Word (.doc) ប្រជុំអាណាព្យាបាលជោគជ័យ!');
      return;
    }

    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>កំណត់ហេតុប្រជុំបច្ចេកទេស - ${techData.schoolName}</title>
        ${WORD_HTML_PROOFING_XML}
        <style>
          ${WORD_HTML_NO_PROOF_CSS}
          body { font-family: 'Khmer OS Siemreap', 'Kantumruy Pro', sans-serif; font-size: 11pt; line-height: 1.6; }
          .header-moul { font-family: 'Khmer OS Muol Light', 'Moul', serif; font-size: 12pt; text-align: center; }
          .title { font-family: 'Khmer OS Muol Light', 'Moul', serif; font-size: 13pt; text-align: center; margin: 15px 0; }
          .table { width: 100%; border-collapse: collapse; margin: 10px 0; }
          .table td { padding: 4px 6px; }
          .signatures { width: 100%; text-align: center; margin-top: 40px; }
          .signatures td { vertical-align: top; width: 33.3%; }
        </style>
      </head>
      <body>
        <div class="header-moul">ព្រះរាជាណាចក្រកម្ពុជា<br>ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
        <p style="text-align:center;">៚ ————— ៚</p>
        <p><strong>${techData.schoolName}</strong></p>
        <p style="text-indent: 30px;">
          ${techData.academicYear}ខែ ${techData.month} ${techData.dayOfWeek} ${techData.dateInWords} ${techData.timeStr} ${techData.room} មានបើកកិច្ចប្រជុំបច្ចេកទេសប្រចាំខែ ${techData.month} ក្រោមអធិបតីភាព${techData.chairpersonName} ${techData.chairpersonRole}។
        </p>

        <p style="font-weight: bold; text-align: center;">សមាសភាពចូលរួម</p>
        <table class="table">
          ${techData.attendees
            .map(
              (att, idx) => `
            <tr>
              <td style="width: 50%;">${toKhmerNum(idx + 1)}. ${att.name}</td>
              <td style="width: 50%;">${att.role}</td>
            </tr>
          `
            )
            .join('')}
        </table>

        <p style="font-weight: bold; text-align: center;">របៀបវារៈ</p>
        <div style="margin-left: 20px;">
          ${techData.agenda.map((ag) => `<p>${ag}</p>`).join('')}
        </div>

        <p style="font-weight: bold; text-align: center; margin-top: 15px;">ដំណោះស្រាយ</p>
        <p><strong>១. សមាជិកក្រុមបច្ចេកទេសទាំងអស់ពិភាក្សាគ្នាក្នុងការកាត់តែងវិញ្ញាសាការត្រួតពិនិត្យស្តង់ដា និង ការធ្វើប័ណ្ណសំណួរ សម្រាប់ការប្រឡងប្រចាំខែ${techData.month} ទាំង ៦ កម្រិតថ្នាក់ដោយ៖</strong></p>
        <div style="margin-left: 25px;">
          ${techData.section1ExamAssignments.map((ex) => `<p>&gt; ${ex.grade} ${ex.assignees}</p>`).join('')}
        </div>

        <p><strong>២.</strong> ${techData.section2SelfStudyAppText}</p>

        <p><strong>៣. សមាជិកបច្ចេកទេសពិភាក្សា និងសហការគ្នាបំពេញទៅលើបណ្ណសំណួរ តេស្តស្ដង់ដាដែលនិងត្រូវប្រឡងប្រចាំខែ កក្កដា ខាងមុខដោយ៖</strong></p>
        <div style="margin-left: 25px;">
          ${techData.section3JulyStandardTestAssignments.map((ex) => `<p>&gt; ${ex.grade} ${ex.assignees}</p>`).join('')}
        </div>

        <p><strong>៤. សមាជិកបច្ចេកទេសពិភាក្សា និងសហការគ្នាទៅលើភាគរយមេរៀន៖</strong></p>
        <div style="margin-left: 25px;">
          ${techData.syllabusProgress.map((p) => `<p>• ${p.text}</p>`).join('')}
        </div>

        <p><strong>៦. ផែនការបន្ត</strong></p>
        <div style="margin-left: 25px;">
          ${techData.futurePlans.map((pl) => `<p>• ${pl}</p>`).join('')}
        </div>

        <p style="text-indent: 30px; margin-top: 20px;">
          ${techData.closingText}
        </p>

        <p style="text-align: right; margin-top: 20px;">
          ${techData.lunarDate}<br>
          ${techData.solarDate}
        </p>

        <table class="signatures">
          <tr>
            <td><strong>${techData.principalRole}</strong><br>${techData.principalTitle}</td>
            <td><strong>${techData.chairpersonSignTitle}</strong><br>${techData.chairpersonSignName}</td>
            <td><strong>${techData.recorderSignTitle}</strong><br>${techData.recorderSignName}</td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', htmlContent], {
      type: 'application/msword',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `កំណត់ហេតុប្រជុំបច្ចេកទេស_គណិតវិទ្យា_វិទ្យាល័យហ៊ុនសែនស្គន់.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('🎉 បានទាញយកឯកសារ Word (.doc) ជោគជ័យ!');
  };

  // Original Reference Photos list from user attachments
  const originalDocImages = [
    {
      src: '/assets/aistudio/image_307608f5.png',
      title: 'ទំព័រទី១៖ សមាសភាពចូលរួម, របៀបវារៈ និងដំណោះស្រាយ',
    },
    {
      src: '/assets/aistudio/image_8315103e.png',
      title: 'ទំព័រទី២៖ ការបែងចែកភារកិច្ចតាមថ្នាក់, ភាគរយមេរៀន និងផែនការបន្ត',
    },
    {
      src: '/assets/aistudio/image_f13f2e4f.png',
      title: 'ទំព័រទី៣៖ កម្រងរូបភាពប្រជុំ (៤សន្លឹក) និងហត្ថលេខា ៣ ភាគី',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto no-print">
      {/* Hidden File Input for uploading meeting photos */}
      <input
        type="file"
        ref={photoInputRef}
        accept="image/*"
        className="hidden"
        onChange={handlePhotoUpload}
      />

      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-5xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[95vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* =========================================================
           TOP CONTROL & TOOLBAR
           ========================================================= */}
        <div className="flex flex-wrap items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 gap-2 shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0 ${
              activeType === 'parents'
                ? 'bg-gradient-to-tr from-amber-600 to-orange-600'
                : 'bg-gradient-to-tr from-sky-600 to-indigo-600'
            }`}>
              {activeType === 'parents' ? (
                <Users className="w-5 h-5" />
              ) : (
                <FileCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-moul text-xs sm:text-sm text-slate-900 dark:text-white leading-tight">
                  {activeType === 'parents'
                    ? 'កំណត់ហេតុនៃកិច្ចប្រជុំអាណាព្យាបាលសិស្ស'
                    : 'កំណត់ហេតុប្រជុំបច្ចេកទេស (MoEYS Official Minutes)'}
                </h3>
                <span className={`hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  activeType === 'parents'
                    ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                    : 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-800'
                }`}>
                  {activeType === 'parents' ? 'គំរូ ៤ ទំព័រ PDF ផ្លូវការ' : 'គំរូផ្លូវការ វិទ្យាល័យ ហ៊ុន សែន ស្គន់'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {activeType === 'parents'
                  ? 'គំរូផ្លូវការ ៤ ទំព័រតាម PDF ទាំងស្រុង • មានកម្រងរូបភាព ៦ ផ្ទាំង • Action Items • អាចកែប្រែ និងបោះពុម្ពបាន'
                  : 'យកតាមគំរូដើមទាំងស្រុង • មានកន្លែងដាក់រូបថត • អាចបន្ថែម និងកែប្រែបាន'}
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {/* Toggle Preview / Edit Mode */}
            <button
              type="button"
              onClick={() => setIsEditingMode(!isEditingMode)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                isEditingMode
                  ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-700 shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
              title={isEditingMode ? 'ប្តូរមកមើលសន្លឹក A4 ផ្លូវការ' : 'ប្តូរមកកែប្រែទិន្នន័យ'}
            >
              {isEditingMode ? (
                <>
                  <Eye className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>មើលទម្រង់ A4 ផ្លូវការ</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>កែសម្រួលទិន្នន័យ (Edit)</span>
                </>
              )}
            </button>

            {/* View Original Reference Scans Modal Button */}
            <button
              type="button"
              onClick={() => setShowOriginalRefModal(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition cursor-pointer"
              title="មើលរូបភាពឯកសារគំរូដើមទាំង ៣ ទំព័រ"
            >
              <ImageIcon className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden md:inline">មើលរូបគំរូដើម</span>
            </button>

            {/* Copy Text */}
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition cursor-pointer"
              title="ចម្លងអត្ថបទកំណត់ហេតុ"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span className="hidden sm:inline">{copied ? 'បានចម្លង!' : 'ចម្លង'}</span>
            </button>

            {/* Download Word */}
            <button
              type="button"
              onClick={handleDownloadWord}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition cursor-pointer"
              title="ទាញយកជាឯកសារ Microsoft Word (.doc)"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Word (.doc)</span>
            </button>

            {/* Print / PDF */}
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-xs transition active:scale-95 cursor-pointer"
              title="បោះពុម្ព ឬរក្សាទុកជា PDF (A4 MoEYS)"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>បោះពុម្ព / PDF</span>
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={() => {
                setUserSelectedType(null);
                onClose();
              }}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Meeting Type Tabs Switcher */}
        <div className="px-4 sm:px-6 pt-2.5 pb-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 overflow-x-auto bg-white dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setUserSelectedType('technical')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                activeType === 'technical'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <span>⚙️ ប្រជុំបច្ចេកទេស (គំរូដើម ស្គន់)</span>
              <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-white/20 text-white">
                គណិតវិទ្យា
              </span>
            </button>

            <button
              type="button"
              onClick={() => setUserSelectedType('monthly')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                activeType === 'monthly'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              📅 ប្រជុំប្រចាំខែ
            </button>

            <button
              type="button"
              onClick={() => setUserSelectedType('parents')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                activeType === 'parents'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <span>👨‍👩‍👧‍👦 ប្រជុំអាណាព្យាបាល</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold ${
                activeType === 'parents' ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
              }`}>
                គំរូ ៤ ទំព័រ PDF
              </span>
            </button>

            <button
              type="button"
              onClick={() => setUserSelectedType('discipline')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                activeType === 'discipline'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              ⚖️ ក្រុមប្រឹក្សាវិន័យ
            </button>
          </div>

          {activeType === 'technical' && (
            <button
              type="button"
              onClick={handleResetToDefault}
              className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer transition shrink-0"
              title="កំណត់ទិន្នន័យទាំងអស់ត្រឡប់ទៅជាគំរូដើមវិញ"
            >
              <RotateCcw className="w-3 h-3" />
              <span>ស្ដារគំរូលំនាំដើម</span>
            </button>
          )}

          {activeType === 'parents' && (
            <div className="flex items-center gap-2.5 shrink-0">
              <a
                href="/assets/aistudio/_______________________________aa6909ca.pdf"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer transition"
                title="បើកមើលឯកសារ PDF គំរូដើមជាក់ស្តែង"
              >
                <ExternalLink className="w-3 h-3" />
                <span>មើល PDF គំរូដើម</span>
              </a>
              <button
                type="button"
                onClick={handleResetParentsToDefault}
                className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer transition"
                title="កំណត់ទិន្នន័យទាំងអស់ត្រឡប់ទៅជាគំរូដើមតាម PDF វិញ"
              >
                <RotateCcw className="w-3 h-3" />
                <span>ស្ដារគំរូដើម PDF</span>
              </button>
            </div>
          )}
        </div>

        {/* =========================================================
           BODY CONTENT AREA
           ========================================================= */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-slate-100 dark:bg-slate-950/50">
          {activeType === 'technical' ? (
            /* TECHNICAL MEETING MINUTES VIEW */
            isEditingMode ? (
              /* =========================================================
                 INTERACTIVE EDITOR MODE (កែសម្រួលទិន្នន័យ)
                 ========================================================= */
              <div className="max-w-4xl mx-auto space-y-6 pb-8">
                {/* Information Callout Banner */}
                <div className="p-4 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-2xl flex items-start justify-between gap-3 text-xs text-sky-900 dark:text-sky-200">
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold">
                        ទម្រង់កែសម្រួលកំណត់ហេតុប្រជុំបច្ចេកទេស
                      </p>
                      <p className="text-sky-700 dark:text-sky-300 mt-0.5">
                        លោកគ្រូអ្នកគ្រូអាចកែសម្រួលសមាសភាព, របៀបវារៈ, ការបែងចែកវិញ្ញាសា, ភាគរយមេរៀន, ផែនការបន្ត និងបញ្ចូលរូបថតពីកុំព្យូទ័រ ឬទូរស័ព្ទ។ ទិន្នន័យត្រូវបានរក្សាទុកដោយស្វ័យប្រវត្តិ។
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsEditingMode(false)}
                    className="px-3 py-1.5 bg-sky-600 text-white rounded-lg font-bold hover:bg-sky-700 shrink-0 cursor-pointer shadow-xs"
                  >
                    មើលទម្រង់ A4
                  </button>
                </div>

                {/* Section A: កាលបរិច្ឆេទ & ព័ត៌មានទូទៅនៃកិច្ចប្រជុំ */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b pb-2">
                    <Calendar className="w-4 h-4 text-sky-600" />
                    <span>កាលបរិច្ឆេទ និងព័ត៌មានបើកកិច្ចប្រជុំ</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                        សាលារៀន (School Name)
                      </label>
                      <input
                        type="text"
                        value={techData.schoolName}
                        onChange={(e) => setTechData({ ...techData, schoolName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                        មុខវិជ្ជា (Subject)
                      </label>
                      <input
                        type="text"
                        value={techData.subject}
                        onChange={(e) => setTechData({ ...techData, subject: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                        ខែប្រជុំ (Meeting Month)
                      </label>
                      <input
                        type="text"
                        value={techData.month}
                        onChange={(e) => setTechData({ ...techData, month: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                        ថ្ងៃនៃសប្តាហ៍ & កាលបរិច្ឆេទ
                      </label>
                      <input
                        type="text"
                        value={techData.dateInWords ? `${techData.dayOfWeek} ${techData.dateInWords}` : techData.dayOfWeek}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTechData({ ...techData, dayOfWeek: val, dateInWords: '' });
                        }}
                        className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                        ពេលវេលាចាប់ផ្ដើម
                      </label>
                      <input
                        type="text"
                        value={techData.timeStr}
                        onChange={(e) => setTechData({ ...techData, timeStr: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                        ទីកន្លែង / បន្ទប់ប្រជុំ
                      </label>
                      <input
                        type="text"
                        value={techData.room}
                        onChange={(e) => setTechData({ ...techData, room: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                        ប្រធានអង្គប្រជុំ (Chairperson)
                      </label>
                      <input
                        type="text"
                        value={techData.chairpersonName}
                        onChange={(e) => setTechData({ ...techData, chairpersonName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                        តួនាទីប្រធានប្រជុំ
                      </label>
                      <input
                        type="text"
                        value={techData.chairpersonRole}
                        onChange={(e) => setTechData({ ...techData, chairpersonRole: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Section B: សមាសភាពចូលរួម (Attendees) */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b pb-2">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <Users className="w-4 h-4 text-emerald-600" />
                      <span>សមាសភាពចូលរួម ({toKhmerNum(techData.attendees.length)} នាក់)</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        const newAtt: TechAttendee = {
                          id: `att-${Date.now()}`,
                          no: toKhmerNum(techData.attendees.length + 1),
                          name: 'លោក/លោកស្រី ',
                          role: 'ជាសមាជិកក្រុមបច្ចេកទេស',
                        };
                        setTechData({ ...techData, attendees: [...techData.attendees, newAtt] });
                        showToast('បានបន្ថែមសមាជិកថ្មី');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 rounded-lg text-xs font-bold hover:bg-emerald-100 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>បន្ថែមសមាជិក</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {techData.attendees.map((att, idx) => (
                      <div
                        key={att.id}
                        className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                      >
                        <span className="font-bold text-slate-700 dark:text-slate-300 w-6 text-center">
                          {toKhmerNum(idx + 1)}.
                        </span>
                        <input
                          type="text"
                          value={att.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            const list = [...techData.attendees];
                            list[idx] = { ...list[idx], name: val };
                            setTechData({ ...techData, attendees: list });
                          }}
                          placeholder="ឈ្មោះគ្រូបង្រៀន"
                          className="flex-1 px-2.5 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold placeholder:text-slate-400"
                        />
                        <input
                          type="text"
                          value={att.role}
                          onChange={(e) => {
                            const val = e.target.value;
                            const list = [...techData.attendees];
                            list[idx] = { ...list[idx], role: val };
                            setTechData({ ...techData, attendees: list });
                          }}
                          placeholder="តួនាទី"
                          className="w-36 sm:w-44 px-2 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-semibold placeholder:text-slate-400"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const list = techData.attendees.filter((_, i) => i !== idx);
                            setTechData({ ...techData, attendees: list });
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                          title="លុបសមាជិក"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section C: របៀបវារៈ (Agenda) */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b pb-2">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <FileText className="w-4 h-4 text-indigo-600" />
                      <span>របៀបវារៈអង្គប្រជុំ ({toKhmerNum(techData.agenda.length)} ចំណុច)</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        const newAg = `${toKhmerNum(techData.agenda.length + 1)}. ចំណុចរបៀបវារៈថ្មី`;
                        setTechData({ ...techData, agenda: [...techData.agenda, newAg] });
                        showToast('បានបន្ថែមរបៀបវារៈថ្មី');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 rounded-lg text-xs font-bold hover:bg-indigo-100 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>បន្ថែមរបៀបវារៈ</span>
                    </button>
                  </div>

                  <div className="space-y-2 text-xs">
                    {techData.agenda.map((ag, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="font-bold text-indigo-700 dark:text-indigo-400 w-5 text-center">
                          {toKhmerNum(idx + 1)}.
                        </span>
                        <input
                          type="text"
                          value={ag}
                          onChange={(e) => {
                            const val = e.target.value;
                            const list = [...techData.agenda];
                            list[idx] = val;
                            setTechData({ ...techData, agenda: list });
                          }}
                          className="flex-1 px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const list = techData.agenda.filter((_, i) => i !== idx);
                            setTechData({ ...techData, agenda: list });
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section D: ដំណោះស្រាយ និងការបែងចែកកាត់តែងវិញ្ញាសា */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b pb-2">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <span>ដំណោះស្រាយ ១៖ ការកាត់តែងវិញ្ញាសា និងប័ណ្ណសំណួរប្រចាំខែ</span>
                  </h4>

                  <div className="space-y-2.5 text-xs">
                    {techData.section1ExamAssignments.map((item, idx) => (
                      <div
                        key={item.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                      >
                        <div className="sm:col-span-4 font-bold text-indigo-700 dark:text-indigo-400">
                          <input
                            type="text"
                            value={item.grade}
                            onChange={(e) => {
                              const val = e.target.value;
                              const list = [...techData.section1ExamAssignments];
                              list[idx] = { ...list[idx], grade: val };
                              setTechData({ ...techData, section1ExamAssignments: list });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 text-slate-950 dark:text-white font-bold"
                          />
                        </div>
                        <div className="sm:col-span-7">
                          <input
                            type="text"
                            value={item.assignees}
                            onChange={(e) => {
                              const val = e.target.value;
                              const list = [...techData.section1ExamAssignments];
                              list[idx] = { ...list[idx], assignees: val };
                              setTechData({ ...techData, section1ExamAssignments: list });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 text-slate-950 dark:text-white font-bold"
                          />
                        </div>
                        <div className="sm:col-span-1 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              const list = techData.section1ExamAssignments.filter((_, i) => i !== idx);
                              setTechData({ ...techData, section1ExamAssignments: list });
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Section D2: Self-Study Text */}
                  <div className="pt-3 border-t">
                    <label className="font-bold text-xs text-slate-900 dark:text-slate-100 block mb-1">
                      ដំណោះស្រាយ ២៖ ការណែនាំសិស្សរៀនបន្ថែម (YouTube & App)
                    </label>
                    <textarea
                      rows={2}
                      value={techData.section2SelfStudyAppText}
                      onChange={(e) => setTechData({ ...techData, section2SelfStudyAppText: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold text-xs"
                    />
                  </div>

                  {/* Section D3: July Standard Test */}
                  <div className="pt-3 border-t space-y-2">
                    <label className="font-bold text-xs text-slate-900 dark:text-slate-100 block">
                      ដំណោះស្រាយ ៣៖ បណ្ណសំណួរ តេស្តស្ដង់ដាខែបន្ទាប់
                    </label>
                    <div className="space-y-2">
                      {techData.section3JulyStandardTestAssignments.map((item, idx) => (
                        <div key={item.id} className="grid grid-cols-12 gap-2 text-xs">
                          <input
                            type="text"
                            value={item.grade}
                            onChange={(e) => {
                              const val = e.target.value;
                              const list = [...techData.section3JulyStandardTestAssignments];
                              list[idx] = { ...list[idx], grade: val };
                              setTechData({ ...techData, section3JulyStandardTestAssignments: list });
                            }}
                            className="col-span-4 px-2.5 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                          />
                          <input
                            type="text"
                            value={item.assignees}
                            onChange={(e) => {
                              const val = e.target.value;
                              const list = [...techData.section3JulyStandardTestAssignments];
                              list[idx] = { ...list[idx], assignees: val };
                              setTechData({ ...techData, section3JulyStandardTestAssignments: list });
                            }}
                            className="col-span-8 px-2.5 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Section D4: Syllabus Progress Percentages */}
                  <div className="pt-3 border-t space-y-2">
                    <label className="font-bold text-xs text-slate-900 dark:text-slate-100 block">
                      ដំណោះស្រាយ ៤៖ ភាគរយមេរៀនតាមកម្រិតថ្នាក់ (Syllabus Completion)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      {techData.syllabusProgress.map((prog, idx) => (
                        <div
                          key={prog.id}
                          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                        >
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-slate-900 dark:text-slate-100">{prog.grade}</span>
                            <span className="font-bold text-sky-600 dark:text-sky-400">
                              {toKhmerNum(prog.percent)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={prog.percent}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              const list = [...techData.syllabusProgress];
                              list[idx] = {
                                ...list[idx],
                                percent: val,
                                text: `${list[idx].grade}បង្រៀនបាន ${toKhmerNum(val)} ភាគរយ`,
                              };
                              setTechData({ ...techData, syllabusProgress: list });
                            }}
                            className="w-full accent-sky-600"
                          />
                          <input
                            type="text"
                            value={prog.text}
                            onChange={(e) => {
                              const val = e.target.value;
                              const list = [...techData.syllabusProgress];
                              list[idx] = { ...list[idx], text: val };
                              setTechData({ ...techData, syllabusProgress: list });
                            }}
                            className="w-full mt-1.5 px-2 py-1 rounded text-[11px] border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Section E: ផែនការបន្ត (Future Plans) */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b pb-2">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <ChevronRight className="w-4 h-4 text-emerald-600" />
                      <span>៦. ផែនការបន្ត ({toKhmerNum(techData.futurePlans.length)} ចំណុច)</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        const newPlan = 'ចំណុចផែនការបន្តថ្មី...';
                        setTechData({ ...techData, futurePlans: [...techData.futurePlans, newPlan] });
                        showToast('បានបន្ថែមផែនការបន្តថ្មី');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 rounded-lg text-xs font-bold hover:bg-emerald-100 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>បន្ថែមផែនការ</span>
                    </button>
                  </div>

                  <div className="space-y-2 text-xs">
                    {techData.futurePlans.map((pl, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="font-bold text-slate-700 dark:text-slate-300">•</span>
                        <input
                          type="text"
                          value={pl}
                          onChange={(e) => {
                            const val = e.target.value;
                            const list = [...techData.futurePlans];
                            list[idx] = val;
                            setTechData({ ...techData, futurePlans: list });
                          }}
                          className="flex-1 px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const list = techData.futurePlans.filter((_, i) => i !== idx);
                            setTechData({ ...techData, futurePlans: list });
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section F: ៧. កម្រងរូបភាពប្រជុំបច្ចេកទេស (Photo Gallery Slots) */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b pb-2">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-sky-600" />
                        <span>៧. កម្រងរូបភាពប្រជុំបច្ចេកទេស ({toKhmerNum(techData.photos.length)} សន្លឹក)</span>
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        លោកគ្រូអាចចុច « Upload រូបថត » ដើម្បីដាក់រូបថតប្រជុំផ្ទាល់ ឬកែប្រែចំណងជើង
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddPhotoSlot}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 text-white rounded-xl text-xs font-bold hover:bg-sky-700 transition cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>បន្ថែមប្រអប់រូបថត</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {techData.photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-800/60 p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                            {photo.title || `រូបភាពទី ${toKhmerNum(idx + 1)}`}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setUploadingTarget({ type: 'technical', index: idx });
                                photoInputRef.current?.click();
                              }}
                              className="px-2.5 py-1 text-[11px] font-bold text-sky-700 bg-sky-100 hover:bg-sky-200 dark:bg-sky-950 dark:text-sky-300 rounded-lg flex items-center gap-1 cursor-pointer transition"
                            >
                              <Upload className="w-3 h-3" />
                              <span>Upload រូបថត</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(idx)}
                              className="p-1 text-slate-400 hover:text-rose-600"
                              title="លុបប្រអប់រូបនេះ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Image Preview Box */}
                        <div className="relative w-full aspect-4/3 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-900 group">
                          {photo.url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={photo.url}
                              alt={photo.caption}
                              className="w-full h-full object-cover"
                              style={{
                                objectPosition: photo.objectPosition || 'center',
                              }}
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                              <ImageIcon className="w-8 h-8 opacity-40 mb-1" />
                              <span className="text-xs">មិនទាន់មានរូបថត</span>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setUploadingTarget({ type: 'technical', index: idx });
                              photoInputRef.current?.click();
                            }}
                            className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 text-white font-bold text-xs transition cursor-pointer"
                          >
                            <Upload className="w-4 h-4" />
                            <span>ចុចដើម្បីផ្លាស់ប្តូររូបថត</span>
                          </button>
                        </div>

                        {/* Caption input */}
                        <div>
                          <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300 block mb-0.5">
                            ចំណងជើងពន្យល់រូបភាព (Caption)៖
                          </label>
                          <input
                            type="text"
                            value={photo.caption}
                            onChange={(e) => {
                              const val = e.target.value;
                              const list = [...techData.photos];
                              list[idx] = { ...list[idx], caption: val };
                              setTechData({ ...techData, photos: list });
                            }}
                            placeholder="ពន្យល់រូបភាព..."
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold placeholder:text-slate-400"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Section F2: Closing Statement */}
                  <div className="pt-3 border-t">
                    <label className="font-bold text-xs text-slate-900 dark:text-slate-100 block mb-1">
                      សេចក្តីបញ្ចប់នៃអង្គប្រជុំ (Closing Statement)
                    </label>
                    <textarea
                      rows={2}
                      value={techData.closingText}
                      onChange={(e) => setTechData({ ...techData, closingText: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold text-xs focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                {/* Section G: កាលបរិច្ឆេទ & ហត្ថលេខា */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-indigo-200 dark:border-indigo-900 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b pb-3">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-purple-600" />
                        <span>ហត្ថលេខា ៣ ភាគី និងកាលបរិច្ឆេទចន្ទគតិ-សុរិយគតិ</span>
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        លោកគ្រូអាចចុចប៊ូតុងអូតូដើម្បីបំពេញកាលបរិច្ឆេទចន្ទគតិ និងសុរិយគតិដោយស្វ័យប្រវត្តិ
                      </p>
                    </div>

                    {/* Quick Automatic Date Generation Buttons */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleAutoFillDates(new Date(), false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer active:scale-95"
                        title="បំពេញកាលបរិច្ឆេទថ្ងៃនេះជាចន្ទគតិ និងសុរិយគតិដោយស្វ័យប្រវត្តិ"
                      >
                        <Zap className="w-3.5 h-3.5 text-amber-300" />
                        <span>⚡ ដាក់អូតូថ្ងៃនេះ (Auto Today)</span>
                      </button>

                      <label
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 rounded-xl text-xs font-bold transition cursor-pointer"
                        title="ជ្រើសរើសថ្ងៃណាមួយដើម្បីបំលែងជាចន្ទគតិ និងសុរិយគតិអូតូ"
                      >
                        <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        <span>រើសថ្ងៃអូតូ៖</span>
                        <input
                          type="date"
                          className="bg-transparent border-0 p-0 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
                          onChange={(e) => {
                            if (e.target.value) {
                              const [y, m, d] = e.target.value.split('-').map(Number);
                              const selected = new Date(y, m - 1, d);
                              handleAutoFillDates(selected, false);
                            }
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setTechData((prev) => ({
                            ...prev,
                            lunarDate: 'ថ្ងៃអង្គារ ១រោច ខែ បឋមាសាឍ ឆ្នាំម្សាញ់ សប្តស័ក ព.ស ២៥៧០',
                            solarDate: 'ស្គន់ ថ្ងៃទី៣០ខែ មិថុនា ឆ្នាំ២០២៦',
                          }));
                          showToast('បានដាក់កាលបរិច្ឆេទតាមគំរូដើម ៣០ មិថុនា ២០២៦');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium transition cursor-pointer"
                        title="កំណត់កាលបរិច្ឆេទតាមឯកសារគំរូដើមថ្ងៃទី ៣០ មិថុនា ២០២៦"
                      >
                        <span>គំរូដើម (៣០ មិថុនា)</span>
                      </button>
                    </div>
                  </div>

                  {/* Auto-fill dates inputs with crisp, high-contrast text and individual auto buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {/* Lunar Date */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <span>កាលបរិច្ឆេទចន្ទគតិ (Lunar Date)</span>
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                            Auto / កែបាន
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const lunar = calculateKhmerLunarDate(new Date());
                            setTechData((prev) => ({ ...prev, lunarDate: lunar }));
                            showToast('បានគណនាចន្ទគតិស្វ័យប្រវត្តិ!');
                          }}
                          className="text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Zap className="w-3 h-3 text-amber-500" />
                          <span>អូតូចន្ទគតិ</span>
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          value={techData.lunarDate}
                          onChange={(e) => setTechData({ ...techData, lunarDate: e.target.value })}
                          placeholder="ឧទាហរណ៍៖ ថ្ងៃអង្គារ ១រោច ខែ បឋមាសាឍ ឆ្នាំម្សាញ់ សប្តស័ក ព.ស ២៥៧០"
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold text-xs shadow-xs focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                        />
                      </div>
                    </div>

                    {/* Solar Date */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <span>កាលបរិច្ឆេទសុរិយគតិ (Solar Date)</span>
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            Auto / កែបាន
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const solar = calculateKhmerSolarDate(new Date(), techData.schoolLocation || 'ស្គន់');
                            setTechData((prev) => ({ ...prev, solarDate: solar }));
                            showToast('បានគណនាសុរិយគតិស្វ័យប្រវត្តិ!');
                          }}
                          className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Zap className="w-3 h-3 text-amber-500" />
                          <span>អូតូសុរិយគតិ</span>
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          value={techData.solarDate}
                          onChange={(e) => setTechData({ ...techData, solarDate: e.target.value })}
                          placeholder="ឧទាហរណ៍៖ ស្គន់ ថ្ងៃទី៣០ខែ មិថុនា ឆ្នាំ២០២៦"
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold text-xs shadow-xs focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
                    {/* Left: Principal */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border-2 border-slate-300 dark:border-slate-700">
                      <p className="font-bold text-center mb-1 text-slate-900 dark:text-slate-100">
                        ភាគីទី១ (នាយកសាលា)
                      </p>
                      <input
                        type="text"
                        value={techData.principalRole}
                        onChange={(e) => setTechData({ ...techData, principalRole: e.target.value })}
                        className="w-full px-2.5 py-1.5 mb-1.5 rounded-lg text-center border-2 border-slate-300 dark:border-slate-600 font-bold bg-white dark:bg-slate-900 text-slate-950 dark:text-white"
                      />
                      <input
                        type="text"
                        value={techData.principalTitle}
                        onChange={(e) => setTechData({ ...techData, principalTitle: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg text-center border-2 border-slate-300 dark:border-slate-600 font-bold bg-white dark:bg-slate-900 text-slate-950 dark:text-white"
                      />
                    </div>

                    {/* Center: Chairperson */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border-2 border-slate-300 dark:border-slate-700">
                      <p className="font-bold text-center mb-1 text-slate-900 dark:text-slate-100">
                        ភាគីទី២ (ប្រធានអង្គប្រជុំ)
                      </p>
                      <input
                        type="text"
                        value={techData.chairpersonSignTitle}
                        onChange={(e) => setTechData({ ...techData, chairpersonSignTitle: e.target.value })}
                        className="w-full px-2.5 py-1.5 mb-1.5 rounded-lg text-center border-2 border-slate-300 dark:border-slate-600 font-bold bg-white dark:bg-slate-900 text-slate-950 dark:text-white"
                      />
                      <input
                        type="text"
                        value={techData.chairpersonSignName}
                        onChange={(e) => setTechData({ ...techData, chairpersonSignName: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg text-center border-2 border-slate-300 dark:border-slate-600 font-bold bg-white dark:bg-slate-900 text-slate-950 dark:text-white"
                      />
                    </div>

                    {/* Right: Recorder */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border-2 border-slate-300 dark:border-slate-700">
                      <p className="font-bold text-center mb-1 text-slate-900 dark:text-slate-100">
                        ភាគីទី៣ (អ្នកកត់ត្រា)
                      </p>
                      <input
                        type="text"
                        value={techData.recorderSignTitle}
                        onChange={(e) => setTechData({ ...techData, recorderSignTitle: e.target.value })}
                        className="w-full px-2.5 py-1.5 mb-1.5 rounded-lg text-center border-2 border-slate-300 dark:border-slate-600 font-bold bg-white dark:bg-slate-900 text-slate-950 dark:text-white"
                      />
                      <input
                        type="text"
                        value={techData.recorderSignName}
                        onChange={(e) => setTechData({ ...techData, recorderSignName: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg text-center border-2 border-slate-300 dark:border-slate-600 font-bold bg-white dark:bg-slate-900 text-slate-950 dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom Done Editing Bar */}
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-slate-500">
                    ទិន្នន័យត្រូវបានរក្សាទុកដោយស្វ័យប្រវត្តិក្នុង Browser
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsEditingMode(false)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-md transition cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>ពិនិត្យមើលទម្រង់ A4 ផ្លូវការ</span>
                  </button>
                </div>
              </div>
            ) : (
              /* =========================================================
                 OFFICIAL A4 SHEET PREVIEW (ទម្រង់ A4 ផ្លូវការ ដូចរូបថត ១០០%)
                 ========================================================= */
              <div className="space-y-6 pb-8">
                {/* A4 Sheet Container */}
                <div className="bg-white text-slate-950 p-8 sm:p-14 rounded-2xl shadow-xl max-w-4xl mx-auto border border-slate-300 font-sans text-xs sm:text-sm leading-relaxed space-y-6">
                  {/* TOP HEADER: School Seal (Left) + National Motto (Center) */}
                  <div className="flex items-start justify-between">
                    {/* Left: Official Circular Seal of Hun Sen Skun High School */}
                    <div className="text-left flex flex-col items-start">
                      <div className="flex items-center gap-2">
                        <HunSenSkunLogo className="w-14 h-14 sm:w-16 sm:h-16 shrink-0" />
                      </div>
                      <h4 className="font-moul text-xs sm:text-sm text-slate-900 mt-1">
                        {techData.schoolName}
                      </h4>
                      {techData.docRefNumber && (
                        <p className="text-[11px] text-slate-600">
                          លេខ៖ {techData.docRefNumber}
                        </p>
                      )}
                    </div>

                    {/* Center: National Motto */}
                    <div className="text-center flex-1 pr-14 sm:pr-16">
                      <h2 className="font-moul text-sm sm:text-base text-slate-950 tracking-wide">
                        ព្រះរាជាណាចក្រកម្ពុជា
                      </h2>
                      <h3 className="font-moul text-xs sm:text-sm text-slate-900 mt-1">
                        ជាតិ សាសនា ព្រះមហាក្សត្រ
                      </h3>
                      <KhmerHeaderDivider />
                    </div>
                  </div>

                  {/* Introductory Narrative Paragraph */}
                  <div className="text-justify pt-2">
                    <p className="indent-8 sm:indent-12 text-slate-900 leading-relaxed text-xs sm:text-sm">
                      {techData.academicYear}ខែ {techData.month} {techData.dayOfWeek} {techData.dateInWords} {techData.timeStr} {techData.room} មានបើកកិច្ចប្រជុំបច្ចេកទេសប្រចាំខែ {techData.month} ក្រោមអធិបតីភាព{techData.chairpersonName} {techData.chairpersonRole}។
                    </p>
                  </div>

                  {/* SECTION 1: សមាសភាពចូលរួម */}
                  <div className="space-y-2 pt-2">
                    <h4 className="font-moul text-xs sm:text-sm text-center text-slate-950">
                      សមាសភាពចូលរួម
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 pt-1 text-xs sm:text-sm">
                      {techData.attendees.map((att, idx) => (
                        <div
                          key={att.id}
                          className="flex items-center justify-between border-b border-dotted border-slate-200 pb-0.5"
                        >
                          <span className="font-semibold text-slate-900">
                            {toKhmerNum(idx + 1)}. {att.name}
                          </span>
                          <span className="text-slate-700 italic">
                            {att.role}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SECTION 2: របៀបវារៈ */}
                  <div className="space-y-1.5 pt-4">
                    <h4 className="font-moul text-xs sm:text-sm text-center text-slate-950">
                      របៀបវារៈ
                    </h4>

                    <div className="max-w-md mx-auto space-y-1 pt-1 text-xs sm:text-sm">
                      {techData.agenda.map((ag, idx) => (
                        <div key={idx} className="font-medium text-slate-900">
                          {ag}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SECTION 3: ដំណោះស្រាយ */}
                  <div className="space-y-4 pt-4">
                    <h4 className="font-moul text-xs sm:text-sm text-center text-slate-950">
                      ដំណោះស្រាយ
                    </h4>

                    {/* 1. Exam Drafting Assignments */}
                    <div className="space-y-1.5 text-xs sm:text-sm">
                      <p className="font-bold text-slate-950 text-justify">
                        ១. សមាជិកក្រុមបច្ចេកទេសទាំងអស់ពិភាក្សាគ្នាក្នុងការកាត់តែងវិញ្ញាសាការត្រួតពិនិត្យស្តង់ដា និង ការធ្វើប័ណ្ណសំណួរ សម្រាប់ការប្រឡងប្រចាំខែ{techData.month} ទាំង ៦ កម្រិតថ្នាក់ដោយ៖
                      </p>

                      <div className="pl-6 sm:pl-8 space-y-1 text-slate-800">
                        {techData.section1ExamAssignments.map((item) => (
                          <div key={item.id} className="flex items-start gap-1.5">
                            <span className="font-bold text-slate-900 shrink-0">&gt;</span>
                            <div>
                              <strong className="text-slate-950">{item.grade}</strong> {item.assignees}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 2. Self study apps */}
                    <div className="text-xs sm:text-sm text-justify">
                      <p className="text-slate-900 leading-relaxed">
                        <strong className="text-slate-950">២.</strong> {techData.section2SelfStudyAppText}
                      </p>
                    </div>

                    {/* 3. Question Cards / Standard Test */}
                    <div className="space-y-1.5 text-xs sm:text-sm">
                      <p className="font-bold text-slate-950 text-justify">
                        ៣. សមាជិកបច្ចេកទេសពិភាក្សា និងសហការគ្នាបំពេញទៅលើបណ្ណសំណួរ តេស្តស្ដង់ដាដែលនិងត្រូវប្រឡងប្រចាំខែ កក្កដា ខាងមុខដោយ៖
                      </p>

                      <div className="pl-6 sm:pl-8 space-y-1 text-slate-800">
                        {techData.section3JulyStandardTestAssignments.map((item) => (
                          <div key={item.id} className="flex items-start gap-1.5">
                            <span className="font-bold text-slate-900 shrink-0">&gt;</span>
                            <div>
                              <strong className="text-slate-950">{item.grade}</strong> {item.assignees}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 4. Lesson Percentages */}
                    <div className="space-y-1.5 text-xs sm:text-sm">
                      <p className="font-bold text-slate-950">
                        ៤. សមាជិកបច្ចេកទេសពិភាក្សា និងសហការគ្នាទៅលើភាគរយមេរៀន៖
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 pl-6 sm:pl-8">
                        {techData.syllabusProgress.map((prog) => (
                          <div key={prog.id} className="flex items-center gap-2 text-slate-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-900 shrink-0" />
                            <span>{prog.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* SECTION 4: ៦. ផែនការបន្ត */}
                  <div className="space-y-2 pt-4">
                    <h4 className="font-bold text-xs sm:text-sm text-slate-950">
                      ៦. ផែនការបន្ត
                    </h4>

                    <div className="pl-6 sm:pl-8 space-y-1 text-xs sm:text-sm text-slate-800">
                      {techData.futurePlans.map((pl, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-900 mt-1.5 shrink-0" />
                          <span>{pl}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SECTION 5: ៧. កម្រងរូបភាពប្រជុំបច្ចេកទេស (Photo Gallery 2x2 Grid) */}
                  <div className="space-y-3 pt-6 border-t border-slate-200">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs sm:text-sm text-slate-950">
                        ៧. កម្រងរូបភាពប្រជុំបច្ចេកទេស
                      </h4>
                      <span className="text-[11px] text-slate-500 italic no-print">
                        (ចុចលើរូបដើម្បី Upload រូបថតថ្មី)
                      </span>
                    </div>

                    {/* 2x2 Grid of Meeting Photos matching Page 3 */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      {techData.photos.map((photo, idx) => (
                        <div
                          key={photo.id}
                          className="space-y-1 group cursor-pointer"
                          onClick={() => {
                            setUploadingTarget({ type: 'technical', index: idx });
                            photoInputRef.current?.click();
                          }}
                        >
                          <div className="relative aspect-4/3 rounded-xl overflow-hidden border border-slate-300 shadow-xs bg-slate-100">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={photo.url}
                              alt={photo.caption}
                              className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-200"
                              style={{
                                objectPosition: photo.objectPosition || 'center',
                              }}
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 text-white font-bold text-xs transition duration-150 no-print">
                              <Upload className="w-4 h-4" />
                              <span>ប្តូររូបថតទី {toKhmerNum(idx + 1)}</span>
                            </div>
                          </div>
                          {photo.caption && (
                            <p className="text-[11px] text-slate-600 text-center italic">
                              {photo.caption}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SECTION 6: Closing Narrative */}
                  <div className="text-justify pt-6">
                    <p className="indent-8 sm:indent-12 text-slate-900 leading-relaxed text-xs sm:text-sm">
                      {techData.closingText}
                    </p>
                  </div>

                  {/* SECTION 7: Dates & 3-Column Signatures */}
                  <div className="pt-6 space-y-4">
                    <div className="text-right text-xs sm:text-sm space-y-0.5 text-slate-900">
                      <p>{techData.lunarDate}</p>
                      <p>{techData.solarDate}</p>
                    </div>

                    {/* 3-Column Signatures exactly matching Page 3 */}
                    <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-6 text-center text-xs sm:text-sm">
                      {/* Left: Principal */}
                      <div>
                        <p className="font-bold text-slate-950">
                          {techData.principalRole}
                        </p>
                        <p className="font-bold text-slate-900 mt-0.5">
                          {techData.principalTitle}
                        </p>
                        <div className="h-20 sm:h-24 flex items-center justify-center text-[10px] text-slate-400 italic">
                          (ហត្ថលេខា និងត្រា)
                        </div>
                      </div>

                      {/* Center: Chairperson */}
                      <div>
                        <p className="font-bold text-slate-950">
                          {techData.chairpersonSignTitle}
                        </p>
                        <div className="h-20 sm:h-24 flex items-center justify-center text-[10px] text-slate-400 italic">
                          (ហត្ថលេខា)
                        </div>
                        <p className="font-bold text-slate-950">
                          {techData.chairpersonSignName}
                        </p>
                      </div>

                      {/* Right: Recorder */}
                      <div>
                        <p className="font-bold text-slate-950">
                          {techData.recorderSignTitle}
                        </p>
                        <div className="h-20 sm:h-24 flex items-center justify-center text-[10px] text-slate-400 italic">
                          (ហត្ថលេខា)
                        </div>
                        <p className="font-bold text-slate-950">
                          {techData.recorderSignName}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating Quick Action to enter Edit Mode */}
                <div className="flex justify-center pt-2 no-print">
                  <button
                    type="button"
                    onClick={() => setIsEditingMode(true)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-full border border-slate-300 dark:border-slate-700 shadow-lg hover:bg-slate-50 transition cursor-pointer font-bold text-xs"
                  >
                    <Edit3 className="w-4 h-4 text-sky-600" />
                    <span>កែសម្រួលខ្លឹមសារ ឬបន្ថែមចំណុចផ្សេងៗ (Edit Content)</span>
                  </button>
                </div>
              </div>
            )
          ) : activeType === 'parents' ? (
            /* PARENT-TEACHER MEETING MINUTES (Full 4-Page PDF Template Replication) */
            <ParentsMeetingView
              data={parentsData}
              onChangeData={setParentsData}
              isEditingMode={isEditingMode}
              setIsEditingMode={setIsEditingMode}
              onUploadPhotoSlot={(idx) => {
                setUploadingTarget({ type: 'parents', index: idx });
                photoInputRef.current?.click();
              }}
              onToast={showToast}
              onResetToDefault={handleResetParentsToDefault}
            />
          ) : (
            /* OTHER MEETING TYPES (Monthly, Discipline) */
            <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-2xl p-6 sm:p-10 shadow-sm max-w-3xl mx-auto font-sans text-slate-900 dark:text-slate-100 text-xs sm:text-sm leading-relaxed space-y-5">
              {/* National Header */}
              <div className="text-center space-y-1">
                <h4 className="font-moul text-sm sm:text-base text-slate-900 dark:text-white">
                  ព្រះរាជាណាចក្រកម្ពុជា
                </h4>
                <h5 className="font-moul text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                  ជាតិ សាសនា ព្រះមហាក្សត្រ
                </h5>
                <KhmerHeaderDivider />
              </div>

              {/* School Header */}
              <div className="flex justify-between items-start pt-2 border-b border-slate-200 dark:border-slate-800 pb-3 text-xs">
                <div>
                  <p className="font-bold">ក្រសួងអប់រំ យុវជន និងកីឡា</p>
                  <p>មន្ទីរអប់រំ យុវជន និងកីឡា ខេត្តកំពង់ចាម</p>
                  <p className="font-bold text-indigo-700 dark:text-indigo-400">
                    {schoolName}
                  </p>
                </div>
                <div className="text-right text-[11px] text-slate-500 dark:text-slate-400">
                  <p>លេខ៖ .................... វ.ស.ស</p>
                  <p>ស្គន់, ឆ្នាំ២០២៦</p>
                </div>
              </div>

              {/* Title */}
              <div className="text-center pt-2">
                <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 uppercase tracking-wide">
                  {activeType === 'monthly'
                    ? 'ប្រជុំប្រចាំខែ'
                    : 'ក្រុមប្រឹក្សាវិន័យ'}
                </span>
                <h3 className="font-moul text-sm sm:text-base text-slate-900 dark:text-white mt-2">
                  {activeType === 'monthly'
                    ? 'កំណត់ហេតុប្រជុំបូកសរុបការងារប្រចាំខែ និងទិសដៅអនុវត្តបន្ត'
                    : 'កំណត់ហេតុប្រជុំក្រុមប្រឹក្សាវិន័យ និងសីលធម៌សាលារៀន'}
                </h3>
              </div>

              {/* Body Placeholder for others */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs space-y-2">
                <p>
                  កំណត់ហេតុប្រជុំនេះត្រូវបានរៀបចំតាមបទដ្ឋានរដ្ឋបាលគរុកោសល្យនៃក្រសួងអប់រំ យុវជន និងកីឡា សម្រាប់ {schoolName}។
                </p>
                <p className="text-slate-500">
                  អ្នកអាចប្តូរទៅកាន់ផ្ទាំង « ⚙️ ប្រជុំបច្ចេកទេស » ឬ « 👨‍👩‍👧‍👦 ប្រជុំអាណាព្យាបាល » ដើម្បីមើលគម្រូពេញលេញទាំងស្រុង រួមទាំងកម្រងរូបភាព និងការបែងចែកភារកិច្ច។
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================
         ORIGINAL REFERENCE SCANS VIEWER MODAL
         ========================================================= */}
      {showOriginalRefModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md">
          <div className="bg-slate-900 text-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-700 shadow-2xl animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-sky-400" />
                  <span>រូបថតឯកសារគំរូដើមជាក់ស្តែង (Original Physical Document Scans)</span>
                </h4>
                <p className="text-[11px] text-slate-400">
                  {originalDocImages[activeRefImageIndex].title}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowOriginalRefModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation tabs */}
            <div className="px-5 py-2 bg-slate-950/70 border-b border-slate-800 flex items-center gap-2 overflow-x-auto">
              {originalDocImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveRefImageIndex(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                    activeRefImageIndex === idx
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  ទំព័រទី {toKhmerNum(idx + 1)}
                </button>
              ))}
            </div>

            {/* Image display */}
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-black/60">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={originalDocImages[activeRefImageIndex].src}
                alt={originalDocImages[activeRefImageIndex].title}
                className="max-h-[68vh] w-auto object-contain rounded-xl shadow-2xl border border-slate-800"
              />
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-xs text-slate-400">
              <span>
                រូបថតគំរូជាក់ស្តែងដែលលោកគ្រូអ្នកគ្រូបានផ្ញើមកពីវិទ្យាល័យ ហ៊ុន សែន ស្គន់
              </span>
              <button
                type="button"
                onClick={() => setShowOriginalRefModal(false)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-semibold"
              >
                បិទផ្ទាំង
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-70 max-w-sm bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl border border-slate-700 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-3 duration-200 backdrop-blur-md">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

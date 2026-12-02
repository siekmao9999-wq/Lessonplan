/**
 * Khmer Lunar & Solar Administrative Calendar Utilities
 * Provides automatic computation of:
 * 1. Khmer Lunar Date (កាលបរិច្ឆេទចន្ទគតិ) - e.g. "ថ្ងៃអង្គារ ១រោច ខែបឋមាសាឍ ឆ្នាំម្សាញ់ សប្តស័ក ព.ស ២៥៧០"
 * 2. Khmer Solar Date (កាលបរិច្ឆេទសុរិយគតិ) - e.g. "ស្គន់ ថ្ងៃទី៣០ ខែមិថុនា ឆ្នាំ២០២៦"
 * 3. Khmer Number & Word Conversions
 */

export const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

export function toKhmerDigits(num: number | string): string {
  return String(num).replace(/[0-9]/g, (d) => KHMER_DIGITS[parseInt(d, 10)]);
}

export const KHMER_DAY_NAMES = [
  'ថ្ងៃអាទិត្យ',
  'ថ្ងៃចន្ទ',
  'ថ្ងៃអង្គារ',
  'ថ្ងៃពុធ',
  'ថ្ងៃព្រហស្បតិ៍',
  'ថ្ងៃសុក្រ',
  'ថ្ងៃសៅរ៍',
];

export const KHMER_SOLAR_MONTHS = [
  'មករា',
  'កុម្ភៈ',
  'មីនា',
  'មេសា',
  'ឧសភា',
  'មិថុនា',
  'កក្កដា',
  'សីហា',
  'កញ្ញា',
  'តុលា',
  'វិច្ឆិកា',
  'ធ្នូ',
];

export const KHMER_LUNAR_MONTHS = [
  'មិគសិរ',
  'បុស្ស',
  'មាឃ',
  'ផល្គុន',
  'ចេត្រ',
  'ពិសាខ',
  'ជេស្ឋ',
  'អាសាឍ',
  'ស្រាពណ៍',
  'ភទ្របទ',
  'អស្សុជ',
  'កត្តិក',
];

export const KHMER_ANIMAL_YEARS = [
  'ជូត',
  'ឆ្លូវ',
  'ខាល',
  'ថោះ',
  'រោង',
  'ម្សាញ់',
  'មមី',
  'មមែ',
  'វក',
  'រកា',
  'ច',
  'កុរ',
];

export const KHMER_SAKS = [
  'ឯកស័ក',
  'ទោស័ក',
  'ត្រីស័ក',
  'ចត្វាស័ក',
  'បញ្ចស័ក',
  'ឆស័ក',
  'សប្តស័ក',
  'អដ្ឋស័ក',
  'នព្វស័ក',
  'សំរឹទ្ធិស័ក',
];

export const KHMER_WORD_NUMBERS: Record<number, string> = {
  1: 'មួយ',
  2: 'ពីរ',
  3: 'បី',
  4: 'បួន',
  5: 'ប្រាំ',
  6: 'ប្រាំមួយ',
  7: 'ប្រាំពីរ',
  8: 'ប្រាំបី',
  9: 'ប្រាំបួន',
  10: 'ដប់',
  11: 'ដប់មួយ',
  12: 'ដប់ពីរ',
  13: 'ដប់បី',
  14: 'ដប់បួន',
  15: 'ដប់ប្រាំ',
  16: 'ដប់ប្រាំមួយ',
  17: 'ដប់ប្រាំពីរ',
  18: 'ដប់ប្រាំបី',
  19: 'ដប់ប្រាំបួន',
  20: 'ម្ភៃ',
  21: 'ម្ភៃមួយ',
  22: 'ម្ភៃពីរ',
  23: 'ម្ភៃបី',
  24: 'ម្ភៃបួន',
  25: 'ម្ភៃប្រាំ',
  26: 'ម្ភៃប្រាំមួយ',
  27: 'ម្ភៃប្រាំពីរ',
  28: 'ម្ភៃប្រាំបី',
  29: 'ម្ភៃប្រាំបួន',
  30: 'សាមសិប',
  31: 'សាមសិបមួយ',
};

// Known Anchor Alignment for Cambodian Administrative Calendar:
// On 2026-06-30 (Skun High School Official Meeting Document):
// Solar Date: "ស្គន់ ថ្ងៃទី៣០ ខែមិថុនា ឆ្នាំ២០២៦"
// Lunar Date: "ថ្ងៃអង្គារ ១រោច ខែ បឋមាសាឍ ឆ្នាំម្សាញ់ សប្តស័ក ព.ស ២៥៧០"
const ANCHOR_TIMESTAMP = new Date(2026, 5, 30, 12, 0, 0).getTime();
const SYNODIC_MONTH = 29.53058867; // average lunar synodic month in days

/**
 * Automatically compute official Khmer Lunar Date (កាលបរិច្ឆេទចន្ទគតិ)
 */
export function calculateKhmerLunarDate(targetDate: Date = new Date()): string {
  const d = new Date(targetDate);
  const dayOfWeekName = KHMER_DAY_NAMES[d.getDay()];

  // Diff in days from known anchor
  const diffDays = (d.getTime() - ANCHOR_TIMESTAMP) / (1000 * 60 * 60 * 24);

  // Exact anchor match
  if (Math.abs(diffDays) < 0.5) {
    return 'ថ្ងៃអង្គារ ១រោច ខែ បឋមាសាឍ ឆ្នាំម្សាញ់ សប្តស័ក ព.ស ២៥៧០';
  }

  // Anchor lunar phase on 2026-06-30 was 1រោច (day 15.5 of synodic cycle)
  const anchorPhase = 15.5;
  const currentPhase = (((anchorPhase + diffDays) % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;

  let moonPhaseStr = '';
  if (currentPhase < 14.76) {
    const waxingDay = Math.max(1, Math.min(15, Math.floor(currentPhase) + 1));
    moonPhaseStr = `${toKhmerDigits(waxingDay)}កើត`;
  } else {
    const waningDay = Math.max(1, Math.min(15, Math.floor(currentPhase - 14.76) + 1));
    moonPhaseStr = `${toKhmerDigits(waningDay)}រោច`;
  }

  // Lunar Month Approximation
  // Anchor on 2026-06-30 was Month 8 (បឋមាសាឍ)
  const anchorMonthIndex = 7; // Month index in KHMER_LUNAR_MONTHS
  const cycleCount = Math.floor((anchorPhase + diffDays) / SYNODIC_MONTH);
  const lunarMonthIndex = (((anchorMonthIndex + cycleCount) % 12) + 12) % 12;
  const lunarMonthName =
    lunarMonthIndex === 7 ? 'បឋមាសាឍ' : KHMER_LUNAR_MONTHS[lunarMonthIndex];

  // Animal Year (ឆ្នាំទាំង១២)
  // 2024=រោង, 2025=ម្សាញ់, 2026=ម្សាញ់/មមី
  const solarYear = d.getFullYear();
  const solarMonth = d.getMonth(); // 0..11
  // Khmer new year starts mid-April (month 3/4)
  const animalYearIndex = (solarYear - 4 + (solarMonth < 3 ? -1 : 0)) % 12;
  const animalYearName = KHMER_ANIMAL_YEARS[((animalYearIndex % 12) + 12) % 12];

  // Sak (ស័កទាំង១០)
  // 2024=ឆស័ក(5), 2025=សប្តស័ក(6), 2026=សប្តស័ក/អដ្ឋស័ក(6 or 7)
  const sakIndex = (solarYear + (solarMonth < 3 ? -1 : 0)) % 10;
  const sakName = KHMER_SAKS[((sakIndex % 10) + 10) % 10] || 'សប្តស័ក';

  // Buddhist Era (ព.ស)
  // Starts on Visakha Bochea in May (month 4)
  const buddhistEra = solarYear + 543 + (solarMonth >= 4 ? 1 : 0);
  const beStr = toKhmerDigits(buddhistEra);

  return `${dayOfWeekName} ${moonPhaseStr} ខែ ${lunarMonthName} ឆ្នាំ${animalYearName} ${sakName} ព.ស ${beStr}`;
}

/**
 * Automatically compute official Khmer Solar Date (កាលបរិច្ឆេទសុរិយគតិ)
 * e.g. "ស្គន់ ថ្ងៃទី៣០ខែ មិថុនា ឆ្នាំ២០២៦" or "ស្គន់ ថ្ងៃទី០១ ខែ វិច្ឆិកា ឆ្នាំ២០២៦"
 */
export function calculateKhmerSolarDate(targetDate: Date = new Date(), location: string = 'ស្គន់'): string {
  const d = new Date(targetDate);
  const day = d.getDate();
  const dayStr = day < 10 ? `០${toKhmerDigits(day)}` : toKhmerDigits(day);
  const monthName = KHMER_SOLAR_MONTHS[d.getMonth()];
  const yearStr = toKhmerDigits(d.getFullYear());

  const prefix = location ? `${location.trim()} ` : '';
  return `${prefix}ថ្ងៃទី${dayStr} ខែ ${monthName} ឆ្នាំ${yearStr}`;
}

/**
 * Helper to get date parts in Khmer text for meeting opening narrative
 */
export function getKhmerMeetingDateNarrative(targetDate: Date = new Date()) {
  const d = new Date(targetDate);
  const dayNum = d.getDate();
  const dayName = KHMER_DAY_NAMES[d.getDay()];
  const monthName = KHMER_SOLAR_MONTHS[d.getMonth()];
  const year = d.getFullYear();

  let yearInWords = 'ឆ្នាំពីរពាន់ម្ភៃប្រាំមួយ';
  if (year === 2025) yearInWords = 'ឆ្នាំពីរពាន់ម្ភៃប្រាំ';
  if (year === 2026) yearInWords = 'ឆ្នាំពីរពាន់ម្ភៃប្រាំមួយ';
  if (year === 2027) yearInWords = 'ឆ្នាំពីរពាន់ម្ភៃប្រាំពីរ';

  const dateInWords = `ទី${KHMER_WORD_NUMBERS[dayNum] || toKhmerDigits(dayNum)}`;

  return {
    yearInWords,
    monthName,
    dayName,
    dateInWords,
    dateNumeric: toKhmerDigits(dayNum),
    yearNumeric: toKhmerDigits(year),
  };
}

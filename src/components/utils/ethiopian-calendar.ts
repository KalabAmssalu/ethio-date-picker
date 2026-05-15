/**
 * Ethiopian (Ge'ez) calendar helpers backed by `ethiopian-calendar-new`
 * for accurate Gregorian ↔ Ethiopian conversion (incl. Pagumē / leap years).
 *
 * Pagumē length is derived from the span between successive Meskerem 1 dates
 * (not the package’s `isEthiopianLeapYear` flag, which can disagree with that
 * span). `gregorianToEthiopian` patches the package quirk where Pagumē day 6
 * maps to the same Gregorian calendar day the library labels as Meskerem 1.
 */

import { differenceInCalendarDays } from "date-fns";
import { toEthiopian, toGregorian } from "ethiopian-calendar-new";

export interface EthiopianDate {
  year: number;
  month: number;
  day: number;
}

function ethiopianMeskeremOneLocal(year: number): Date {
  const r = toGregorian(year, 1, 1);
  return new Date(r.year, r.month - 1, r.day);
}

// Ethiopian month names (Amharic)
export const ETHIOPIAN_MONTHS = [
  "መስከረም",
  "ጥቅምት",
  "ኅዳር",
  "ታሕሳስ",
  "ጥር",
  "የካቲት",
  "መጋቢት",
  "ሚያዝያ",
  "ግንቦት",
  "ሰኔ",
  "ሐምሌ",
  "ነሐሴ",
  "ጳጉሜ",
];

export const ETHIOPIAN_MONTHS_EN = [
  "Meskerem",
  "Tikimt",
  "Hidar",
  "Tahsas",
  "Tir",
  "Yekatit",
  "Megabit",
  "Miyazya",
  "Ginbot",
  "Sene",
  "Hamle",
  "Nehase",
  "Pagumē",
];

export const ETHIOPIAN_DAYS = [
  "ሰ.ሙ",
  "ሞ",
  "ት",
  "ወ",
  "ሓ",
  "ዓ",
  "ቅ",
];

export const ETHIOPIAN_DAYS_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function getDaysInEthiopianMonth(year: number, month: number): number {
  if (month >= 1 && month <= 12) return 30;
  if (month === 13) {
    const daysInYear = differenceInCalendarDays(
      ethiopianMeskeremOneLocal(year + 1),
      ethiopianMeskeremOneLocal(year),
    );
    return daysInYear - 360;
  }
  return 30;
}

/** True when Pagumē has six days (366-day Ethiopian year). */
export function isEthiopianLeapYear(year: number): boolean {
  return getDaysInEthiopianMonth(year, 13) === 6;
}

/** Gregorian `Date` (local) → Ethiopian calendar fields (month 1–13). */
export function gregorianToEthiopian(date: Date): EthiopianDate {
  const gy = date.getFullYear();
  const gm = date.getMonth() + 1;
  const gd = date.getDate();
  const base = toEthiopian(gy, gm, gd);

  if (base.month === 1 && base.day === 1) {
    const priorYear = base.year - 1;
    if (priorYear >= 1 && getDaysInEthiopianMonth(priorYear, 13) === 6) {
      const pag6 = toGregorian(priorYear, 13, 6);
      if (pag6.year === gy && pag6.month === gm && pag6.day === gd) {
        return { year: priorYear, month: 13, day: 6 };
      }
    }
  }

  return { year: base.year, month: base.month, day: base.day };
}

/** Ethiopian calendar fields → local `Date` at midnight. */
export function ethiopianToGregorian(eth: EthiopianDate): Date {
  const r = toGregorian(eth.year, eth.month, eth.day);
  return new Date(r.year, r.month - 1, r.day);
}

export function getEthiopianMonthDates(
  year: number,
  month: number,
): EthiopianDate[] {
  const days = getDaysInEthiopianMonth(year, month);
  return Array.from({ length: days }, (_, i) => ({
    year,
    month,
    day: i + 1,
  }));
}

/** Move by whole Ethiopian months (day clamped to valid days in target month). */
export function addEthiopianMonths(
  eth: EthiopianDate,
  delta: number,
): EthiopianDate {
  let y = eth.year;
  let m = eth.month;
  let d = eth.day;
  let n = m + delta;
  while (n > 13) {
    n -= 13;
    y += 1;
  }
  while (n < 1) {
    n += 13;
    y -= 1;
  }
  const maxD = getDaysInEthiopianMonth(y, n);
  return { year: y, month: n, day: Math.min(d, maxD) };
}

export function formatEthiopianDate(eth: EthiopianDate): string {
  return `${eth.day}/${eth.month}/${eth.year}`;
}

export function areEthiopianDatesEqual(
  date1: EthiopianDate,
  date2: EthiopianDate,
): boolean {
  return (
    date1.year === date2.year &&
    date1.month === date2.month &&
    date1.day === date2.day
  );
}

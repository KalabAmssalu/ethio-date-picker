"use client";

export {
  EthioDatePicker,
  DatePicker,
  type DatePickerProps,
} from "./components/date-picker";

export { EthioDatePickerProvider, useEthioDatePickerConfig } from "./config/context";

export type {
  EthioDatePickerProps,
  EthioDatePickerDefaults,
  EthioDatePickerClassNames,
  EthioDatePickerModalConfig,
  EthioDatePickerPopoverConfig,
  EthioDatePickerCalendarConfig,
  EthioDatePickerValueProps,
  DatePickerMode,
  CalendarType,
  TimeFormat,
  DisplayMode,
} from "./config/types";

export { GregorianCalendarPicker } from "./components/gregorian-calendar-picker";
export { EthiopianCalendarPicker } from "./components/ethiopian-calendar-picker";
export { TimePicker } from "./components/time-picker";
export {
  ManualGregorianOtpRow,
  type ManualGregorianOtpClassNames,
  type ManualGregorianOtpRowProps,
} from "./components/manual-gregorian-otp";

export {
  gregorianToEthiopian,
  ethiopianToGregorian,
  formatEthiopianDate,
  areEthiopianDatesEqual,
  getDaysInEthiopianMonth,
  isEthiopianLeapYear,
  addEthiopianMonths,
  getEthiopianMonthDates,
  ETHIOPIAN_MONTHS,
  ETHIOPIAN_MONTHS_EN,
  ETHIOPIAN_DAYS,
  ETHIOPIAN_DAYS_EN,
  type EthiopianDate,
} from "./components/utils/ethiopian-calendar";

export {
  resolveDatePickerProps,
  getModalSizeDefaults,
  getPopoverWidth,
} from "./config/merge-config";

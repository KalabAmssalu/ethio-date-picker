import type { ReactNode } from "react";
import type { ManualGregorianOtpClassNames } from "../components/manual-gregorian-otp";

export type DatePickerMode = "single" | "range";
export type CalendarType = "gregorian" | "ethiopian" | "both";
export type TimeFormat = "12h" | "24h";
export type DisplayMode = "popover" | "modal";

/** Class name hooks for picker surfaces and sub-parts. */
export interface EthioDatePickerClassNames {
  shell?: string;
  header?: string;
  headerTitle?: string;
  segmentControl?: string;
  segmentButton?: string;
  segmentButtonActive?: string;
  summary?: string;
  trigger?: string;
  todayButton?: string;
  acceptButton?: string;
  cancelButton?: string;
  doneButton?: string;
  timePanel?: string;
  calendarBody?: string;
}

export interface EthioDatePickerModalConfig {
  /** Default width when opened (px). Auto-computed by mode/time if omitted. */
  defaultWidth?: number;
  defaultHeight?: number;
  minWidth?: number;
  minHeight?: number;
  showCloseButton?: boolean;
  draggable?: boolean;
  className?: string;
  overlayClassName?: string;
}

export interface EthioDatePickerPopoverConfig {
  align?: "start" | "center" | "end";
  side?: "top" | "right" | "bottom" | "left";
  sideOffset?: number;
  className?: string;
  /** Tailwind width class or arbitrary value, e.g. `min(96vw,720px)` */
  width?: string;
  showDoneButton?: boolean;
  doneButtonClassName?: string;
}

export interface EthioDatePickerCalendarConfig {
  showNavigationRail?: boolean;
  showEthiopianInCells?: boolean;
  showGregorianInCells?: boolean;
}

export interface EthioDatePickerDefaults {
  mode?: DatePickerMode;
  calendarType?: CalendarType;
  showTime?: boolean;
  timeFormat?: TimeFormat;
  displayMode?: DisplayMode;
  placeholder?: string;
  disabled?: boolean;
  showClear?: boolean;
  showManualGregorianOtp?: boolean;
  classNames?: EthioDatePickerClassNames;
  manualGregorianOtpClassNames?: ManualGregorianOtpClassNames;
  modal?: EthioDatePickerModalConfig;
  popover?: EthioDatePickerPopoverConfig;
  calendar?: EthioDatePickerCalendarConfig;
}

/** Value + change handlers (not part of global defaults). */
export interface EthioDatePickerValueProps {
  selectedDate?: Date;
  onDateChange?: (date: Date | undefined) => void;
  selectedRange?: { from?: Date; to?: Date };
  onRangeChange?: (range: { from?: Date; to?: Date }) => void;
}

export interface EthioDatePickerProps
  extends EthioDatePickerDefaults,
    EthioDatePickerValueProps {
  /** Merged on top of provider defaults; flat props win over `config`. */
  config?: Partial<EthioDatePickerDefaults>;
  triggerButton?: ReactNode;
  /** Extra classes on the default trigger button */
  className?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export type ResolvedEthioDatePickerProps = Required<
  Pick<
    EthioDatePickerDefaults,
    | "mode"
    | "calendarType"
    | "showTime"
    | "timeFormat"
    | "displayMode"
    | "placeholder"
    | "disabled"
    | "showClear"
    | "showManualGregorianOtp"
  >
> &
  EthioDatePickerDefaults &
  EthioDatePickerValueProps & {
    triggerButton?: ReactNode;
    className?: string;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
  };

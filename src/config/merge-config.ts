import type {
  EthioDatePickerDefaults,
  EthioDatePickerProps,
  ResolvedEthioDatePickerProps,
} from "./types";

const PACKAGE_DEFAULTS: EthioDatePickerDefaults = {
  mode: "single",
  calendarType: "both",
  showTime: false,
  timeFormat: "24h",
  displayMode: "popover",
  placeholder: "Pick a date",
  disabled: false,
  showClear: true,
  showManualGregorianOtp: true,
  modal: {
    showCloseButton: true,
    draggable: true,
    minWidth: 380,
    minHeight: 260,
  },
  popover: {
    align: "start",
    sideOffset: 4,
    showDoneButton: true,
  },
  calendar: {
    showNavigationRail: true,
  },
};

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function mergeDeep<T extends Record<string, unknown>>(
  base: T,
  ...sources: Array<Partial<T> | undefined>
): T {
  const out = { ...base };
  for (const src of sources) {
    if (!src) continue;
    for (const key of Object.keys(src) as Array<keyof T>) {
      const next = src[key];
      if (next === undefined) continue;
      const prev = out[key];
      if (isPlainObject(prev) && isPlainObject(next)) {
        out[key] = mergeDeep(
          prev as Record<string, unknown>,
          next as Record<string, unknown>,
        ) as T[keyof T];
      } else {
        out[key] = next as T[keyof T];
      }
    }
  }
  return out;
}

const FLAT_KEYS = [
  "mode",
  "calendarType",
  "showTime",
  "timeFormat",
  "displayMode",
  "placeholder",
  "disabled",
  "showClear",
  "showManualGregorianOtp",
  "classNames",
  "manualGregorianOtpClassNames",
  "modal",
  "popover",
  "calendar",
] as const;

function pickFlatDefaults(
  props: EthioDatePickerProps,
): Partial<EthioDatePickerDefaults> {
  const flat: Partial<EthioDatePickerDefaults> = {};
  for (const key of FLAT_KEYS) {
    if (props[key] !== undefined) {
      (flat as Record<string, unknown>)[key] = props[key];
    }
  }
  return flat;
}

export function resolveDatePickerProps(
  props: EthioDatePickerProps,
  providerDefaults?: EthioDatePickerDefaults,
): ResolvedEthioDatePickerProps {
  const { config, ...rest } = props;
  const flat = pickFlatDefaults(props);

  const merged = mergeDeep(
    { ...PACKAGE_DEFAULTS },
    providerDefaults,
    config,
    flat,
  );

  return {
    ...merged,
    selectedDate: rest.selectedDate,
    onDateChange: rest.onDateChange,
    selectedRange: rest.selectedRange,
    onRangeChange: rest.onRangeChange,
    triggerButton: rest.triggerButton,
    className: rest.className,
    open: rest.open,
    onOpenChange: rest.onOpenChange,
    mode: merged.mode ?? "single",
    calendarType: merged.calendarType ?? "both",
    showTime: merged.showTime ?? false,
    timeFormat: merged.timeFormat ?? "24h",
    displayMode: merged.displayMode ?? "popover",
    placeholder: merged.placeholder ?? "Pick a date",
    disabled: merged.disabled ?? false,
    showClear: merged.showClear ?? true,
    showManualGregorianOtp: merged.showManualGregorianOtp ?? true,
  };
}

export function getModalSizeDefaults(
  showTime: boolean,
  mode: "single" | "range",
): { defaultWidth: number; defaultHeight: number } {
  if (showTime && mode === "range") {
    return { defaultWidth: 1020, defaultHeight: 680 };
  }
  if (showTime) return { defaultWidth: 840, defaultHeight: 620 };
  if (mode === "range") return { defaultWidth: 960, defaultHeight: 640 };
  return { defaultWidth: 720, defaultHeight: 520 };
}

export function getPopoverWidth(
  showTime: boolean,
  mode: "single" | "range",
  override?: string,
): string {
  if (override) return override;
  if (showTime && mode === "range") return "min(99vw, 1020px)";
  if (showTime) return "min(98vw, 840px)";
  if (mode === "range") return "min(98vw, 960px)";
  return "min(96vw, 720px)";
}

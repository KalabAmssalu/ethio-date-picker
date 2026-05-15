"use client";

import { useState, useMemo, useCallback } from "react";
import { format, startOfMonth } from "date-fns";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { DraggableDialogContent } from "./draggable-dialog-content";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../ui/popover";
import { CalendarIcon, X } from "lucide-react";
import { cn } from "../lib/utils";
import { useEthioDatePickerConfig } from "../config/context";
import {
  getModalSizeDefaults,
  getPopoverWidth,
  resolveDatePickerProps,
} from "../config/merge-config";
import type { EthioDatePickerProps } from "../config/types";
import { GregorianCalendarPicker } from "./gregorian-calendar-picker";
import { EthiopianCalendarPicker } from "./ethiopian-calendar-picker";
import { TimePicker } from "./time-picker";
import {
  gregorianToEthiopian,
  ethiopianToGregorian,
  formatEthiopianDate,
} from "./utils/ethiopian-calendar";
import { ManualGregorianOtpRow } from "./manual-gregorian-otp";

export type { EthioDatePickerProps as DatePickerProps };

const segmentBtn =
  "relative flex-1 rounded-full px-2 py-1.5 text-xs font-medium transition-all duration-200";
const segmentActive =
  "bg-[#2C5282] text-white shadow-sm hover:bg-[#234468]";
const segmentIdle =
  "text-slate-700 hover:bg-white/80 border border-transparent";

/** Apply hours/minutes from `timeSource` onto the calendar day of `target`. */
function mergeWallClock(target: Date, timeSource: Date): Date {
  const out = new Date(target);
  out.setHours(
    timeSource.getHours(),
    timeSource.getMinutes(),
    timeSource.getSeconds(),
    timeSource.getMilliseconds(),
  );
  return out;
}

export function EthioDatePicker(props: EthioDatePickerProps) {
  const providerConfig = useEthioDatePickerConfig();
  const resolved = resolveDatePickerProps(props, providerConfig);

  const {
    selectedDate,
    onDateChange,
    selectedRange,
    onRangeChange,
    mode,
    calendarType,
    showTime,
    timeFormat,
    displayMode,
    triggerButton,
    placeholder,
    className = "",
    disabled,
    showClear,
    showManualGregorianOtp,
    manualGregorianOtpClassNames,
    classNames,
    modal: modalConfig,
    popover: popoverConfig,
    calendar: calendarConfig,
    open: openProp,
    onOpenChange,
  } = resolved;

  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = openProp !== undefined;
  const isOpen = isControlled ? openProp : internalOpen;
  const setIsOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );

  const [currentCalendar, setCurrentCalendar] = useState<
    "gregorian" | "ethiopian"
  >(calendarType === "ethiopian" ? "ethiopian" : "gregorian");
  const [currentMonth, setCurrentMonth] = useState(selectedDate || new Date());
  const [navigateToTodayKey, setNavigateToTodayKey] = useState(0);

  const modalDefaults = useMemo(() => {
    const auto = getModalSizeDefaults(showTime, mode);
    return {
      defaultWidth: modalConfig?.defaultWidth ?? auto.defaultWidth,
      defaultHeight: modalConfig?.defaultHeight ?? auto.defaultHeight,
      minWidth: modalConfig?.minWidth ?? 380,
      minHeight: modalConfig?.minHeight ?? 260,
    };
  }, [showTime, mode, modalConfig]);

  const popoverWidth = useMemo(
    () => getPopoverWidth(showTime, mode, popoverConfig?.width),
    [showTime, mode, popoverConfig?.width],
  );

  const shellClass = cn(
    "overflow-hidden rounded-xl border border-sky-200/80 bg-white shadow-lg shadow-sky-900/5",
    classNames?.shell,
  );

  const displayDate = mode === "single" ? selectedDate : selectedRange?.from;
  const ethDate = displayDate ? gregorianToEthiopian(displayDate) : null;

  const formatDisplayText = (): string => {
    if (mode === "single") {
      if (!selectedDate) return placeholder;
      const dateStr = format(selectedDate, "MMM dd, yyyy");
      const timeStr = showTime
        ? ` ${format(selectedDate, timeFormat === "24h" ? "HH:mm" : "hh:mm a")}`
        : "";
      return dateStr + timeStr;
    } else {
      if (!selectedRange?.from) return placeholder;
      const fromStr = format(selectedRange.from, "MMM dd");
      const toStr = selectedRange.to
        ? format(selectedRange.to, "MMM dd, yyyy")
        : "...";
      let timeStr = "";
      if (showTime && selectedRange.from) {
        const tf = timeFormat === "24h" ? "HH:mm" : "hh:mm a";
        if (selectedRange.to) {
          timeStr = ` ${format(selectedRange.from, tf)} – ${format(selectedRange.to, tf)}`;
        } else {
          timeStr = ` ${format(selectedRange.from, tf)}`;
        }
      }
      return `${fromStr} - ${toStr}${timeStr}`;
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (mode === "single") {
      onDateChange?.(undefined as unknown as Date);
    } else {
      onRangeChange?.({ from: undefined, to: undefined });
    }
  };

  const handleConfirm = () => {
    setIsOpen(false);
  };

  const handleJumpToday = () => {
    const now = new Date();
    setNavigateToTodayKey((k) => k + 1);
    const useEthiopianMonthHome =
      calendarType === "ethiopian" ||
      (calendarType === "both" && currentCalendar === "ethiopian");
    if (useEthiopianMonthHome) {
      const te = gregorianToEthiopian(now);
      setCurrentMonth(
        ethiopianToGregorian({
          year: te.year,
          month: te.month,
          day: 1,
        }),
      );
    } else {
      setCurrentMonth(startOfMonth(now));
    }
    if (mode === "single") {
      onDateChange?.(now);
    }
  };

  const snapVisibleMonthToDate = useCallback(
    (d: Date) => {
      const useEthiopianMonthHome =
        calendarType === "ethiopian" ||
        (calendarType === "both" && currentCalendar === "ethiopian");
      if (useEthiopianMonthHome) {
        const te = gregorianToEthiopian(d);
        setCurrentMonth(
          ethiopianToGregorian({
            year: te.year,
            month: te.month,
            day: 1,
          }),
        );
      } else {
        setCurrentMonth(startOfMonth(d));
      }
    },
    [calendarType, currentCalendar],
  );

  const manualOtpRowClassNames = useMemo(() => {
    if (!manualGregorianOtpClassNames) return undefined;
    const { section: _s, ...rest } = manualGregorianOtpClassNames;
    return rest;
  }, [manualGregorianOtpClassNames]);

  const todayButton = (
    <Button
      type="button"
      variant="outline"
      onClick={handleJumpToday}
      disabled={disabled}
      className="h-7 shrink-0 rounded-full border-sky-200 bg-white px-3 text-xs font-medium text-[#2C5282] hover:bg-sky-50"
    >
      Today
    </Button>
  );

  const renderSummaryRow = (surface: "modal" | "popover") => {
    const todayEnd = (extra?: string) => (
      <div
        className={cn(
          "flex shrink-0 justify-center sm:justify-end",
          surface === "modal" && "sm:pr-12",
          extra,
        )}
      >
        {todayButton}
      </div>
    );

    if (mode === "range") {
      const from = selectedRange?.from;
      const to = selectedRange?.to;
      const df =
        showTime && timeFormat === "24h"
          ? "MMM d, yyyy · HH:mm"
          : showTime
            ? "MMM d, yyyy · h:mm a"
            : "MMM d, yyyy";

      if (from && to) {
        const ethFrom = gregorianToEthiopian(from);
        const ethTo = gregorianToEthiopian(to);
        return (
          <div className="flex flex-col gap-2 border-t border-sky-100 bg-sky-50/40 px-2 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-[0.6rem] font-semibold uppercase tracking-wide text-sky-800/80">
                Selected range
              </p>
              <p className="truncate text-xs font-medium text-slate-800 tabular-nums">
                {format(from, df)} – {format(to, df)}
              </p>
              <p className="truncate text-[0.7rem] font-medium text-sky-900/85 tabular-nums">
                {formatEthiopianDate(ethFrom)} → {formatEthiopianDate(ethTo)}
              </p>
            </div>
            <div
              className={cn(
                "flex shrink-0 justify-center sm:px-1",
                surface === "modal" && "sm:pr-10",
              )}
            >
              {todayButton}
            </div>
          </div>
        );
      }

      if (from) {
        return (
          <div className="flex flex-col gap-2 border-t border-sky-100 bg-sky-50/30 px-2 py-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1 text-left">
              <p className="text-[0.6rem] font-semibold uppercase tracking-wide text-sky-800/80">
                Range (start)
              </p>
              <p className="text-xs font-medium text-slate-800 tabular-nums">
                {format(from, df)}
              </p>
              <p className="text-[0.7rem] text-muted-foreground">
                Select an end date on the calendar.
              </p>
            </div>
            {todayEnd()}
          </div>
        );
      }

      return (
        <div className="flex flex-col items-center gap-2 border-t border-sky-100 bg-sky-50/30 px-2 py-2 text-center sm:flex-row sm:justify-between">
          <p className="text-xs text-muted-foreground sm:flex-1 sm:text-left">
            Select a start date, then an end date. Your range will show here.
          </p>
          {todayEnd()}
        </div>
      );
    }

    if (displayDate && ethDate) {
      return (
        <div className="flex flex-col gap-2 border-t border-sky-100 bg-sky-50/40 px-2 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[0.6rem] font-semibold uppercase tracking-wide text-sky-800/80">
              Ethiopian date
            </p>
            <p className="truncate text-xs font-medium text-slate-800 tabular-nums">
              {formatEthiopianDate(ethDate)}
            </p>
          </div>
          <div
            className={cn(
              "flex shrink-0 justify-center sm:px-1",
              surface === "modal" && "sm:pr-10",
            )}
          >
            {todayButton}
          </div>
          <div
            className={cn(
              "min-w-0 flex-1 sm:text-right",
              surface === "modal" && "pr-10 sm:pr-12",
            )}
          >
            <p className="text-[0.6rem] font-semibold uppercase tracking-wide text-sky-800/80">
              Gregorian date
            </p>
            <p className="truncate text-xs font-medium text-slate-800 tabular-nums">
              {format(displayDate, "dd/MM/yyyy")}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center gap-2 border-t border-sky-100 bg-sky-50/30 px-2 py-2 text-center sm:flex-row sm:justify-between">
        <p className="text-xs text-muted-foreground sm:flex-1 sm:text-left">
          Choose a date to see both calendars summarized here.
        </p>
        {todayEnd()}
      </div>
    );
  };

  const renderManualGregorianOtp = (surface: "modal" | "popover") => {
    if (!showManualGregorianOtp) return null;

    const sectionClass = manualGregorianOtpClassNames?.section;

    const inner =
      mode === "single" ? (
        <ManualGregorianOtpRow
          label="Gregorian (type & Enter)"
          value={selectedDate}
          onApply={(d) => {
            onDateChange?.(d);
            snapVisibleMonthToDate(d);
          }}
          showTime={showTime}
          timeFormat={timeFormat}
          disabled={disabled}
          classNames={manualOtpRowClassNames}
        />
      ) : (
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:gap-6">
          <ManualGregorianOtpRow
            label="Range start (type & Enter)"
            value={selectedRange?.from}
            onApply={(d) => {
              snapVisibleMonthToDate(d);
              onRangeChange?.({ from: d, to: undefined });
            }}
            showTime={showTime}
            timeFormat={timeFormat}
            disabled={disabled}
            classNames={manualOtpRowClassNames}
            showEnterHint={false}
          />
          <ManualGregorianOtpRow
            label="Range end (type & Enter)"
            value={selectedRange?.to}
            onApply={(d) => {
              const from = selectedRange?.from;
              if (!from) return;
              snapVisibleMonthToDate(d);
              if (d < from) {
                onRangeChange?.({ from: d, to: from });
              } else {
                onRangeChange?.({ from, to: d });
              }
            }}
            showTime={showTime}
            timeFormat={timeFormat}
            disabled={disabled || !selectedRange?.from}
            classNames={manualOtpRowClassNames}
            showEnterHint={false}
          />
        </div>
      );

    return (
      <div
        className={cn(
          "border-t border-sky-100/90 bg-white/95 px-2 py-2",
          surface === "modal" && "pr-10 sm:pr-12",
          sectionClass,
        )}
      >
        {inner}
        {mode === "range" ? (
          <p className="mt-2 text-[0.6rem] text-slate-500">
            Press{" "}
            <kbd className="rounded border border-sky-200 bg-white px-0.5 font-mono text-[0.55rem]">
              Enter
            </kbd>{" "}
            in any digit box to apply that row.
          </p>
        ) : null}
      </div>
    );
  };

  const calendarBody = (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col overflow-hidden p-2",
        mode === "range" && "min-h-[min(48vh,400px)] sm:min-h-[380px]",
        mode === "single" && "min-h-[260px]",
      )}
    >
      {calendarType === "both" && (
        <div className="flex min-h-0 flex-1 flex-col">
          <GregorianCalendarPicker
            selectedDate={selectedDate}
            onSelectDate={onDateChange}
            selectedRange={selectedRange}
            onSelectRange={onRangeChange}
            mode={mode}
            currentMonth={currentMonth}
            onMonthChange={setCurrentMonth}
            showEthiopianInCells
            navigationCalendar={currentCalendar}
            showNavigationRail={calendarConfig?.showNavigationRail ?? true}
          />
        </div>
      )}
      {calendarType === "gregorian" && (
        <div className="flex min-h-0 flex-1 flex-col">
          <GregorianCalendarPicker
            selectedDate={selectedDate}
            onSelectDate={onDateChange}
            selectedRange={selectedRange}
            onSelectRange={onRangeChange}
            mode={mode}
            currentMonth={currentMonth}
            onMonthChange={setCurrentMonth}
            showEthiopianInCells={false}
            showNavigationRail={calendarConfig?.showNavigationRail ?? true}
          />
        </div>
      )}
      {calendarType === "ethiopian" && (
        <EthiopianCalendarPicker
          selectedDate={selectedDate}
          onSelectDate={onDateChange}
          selectedRange={selectedRange}
          onSelectRange={onRangeChange}
          mode={mode}
          showGregorianInCells
          navigateToTodayKey={navigateToTodayKey}
        />
      )}
    </div>
  );

  const calendarTypeSegment =
    calendarType === "both" ? (
      <div
        className="flex min-w-[11rem] shrink-0 rounded-full border border-sky-200/90 bg-white/90 p-0.5 shadow-inner shadow-sky-900/5"
        role="tablist"
        aria-label="Calendar type"
      >
        <button
          type="button"
          role="tab"
          aria-selected={currentCalendar === "ethiopian"}
          onClick={() => setCurrentCalendar("ethiopian")}
          className={cn(
            segmentBtn,
            currentCalendar === "ethiopian" ? segmentActive : segmentIdle,
          )}
        >
          Ethiopian
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={currentCalendar === "gregorian"}
          onClick={() => setCurrentCalendar("gregorian")}
          className={cn(
            segmentBtn,
            currentCalendar === "gregorian" ? segmentActive : segmentIdle,
          )}
        >
          Gregorian
        </button>
      </div>
    ) : null;

  const renderPickerShell = (surface: "modal" | "popover") => {
    const headerTrailing =
      surface === "modal" ? (
        <div className="flex min-w-0 shrink-0 flex-wrap items-center justify-end gap-1.5">
          {calendarTypeSegment}
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsOpen(false)}
            className="h-8 shrink-0 rounded-full border-sky-200 bg-slate-100/90 px-3 text-sm font-medium text-slate-800 hover:bg-slate-200/90"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            className="h-8 shrink-0 rounded-full bg-[#2C5282] px-3 text-sm font-medium text-white shadow-sm hover:bg-[#234468]"
          >
            Accept
          </Button>
        </div>
      ) : (
        calendarTypeSegment
      );

    return (
      <div
        className={cn(
          shellClass,
          "flex min-h-0 flex-col",
          surface === "modal"
            ? "h-full max-h-full min-h-0 flex-1"
            : mode === "range"
              ? "max-h-[min(92vh,680px)] min-h-[min(52vh,440px)]"
              : "max-h-[min(90vh,600px)]",
        )}
      >
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-sky-100/90 bg-gradient-to-r from-sky-50/50 to-white px-2 py-2",
            surface === "modal" &&
              "cursor-grab pr-11 active:cursor-grabbing sm:pr-12",
          )}
          {...(surface === "modal" ? ({ "data-drag-handle": "" } as const) : {})}
        >
          <h2 className="min-w-0 flex-1 text-left text-sm font-semibold text-slate-900">
            {showTime
              ? mode === "range"
                ? "Select date & time range"
                : "Select date & time"
              : mode === "single"
                ? "Select date"
                : "Select date range"}
          </h2>
          {headerTrailing}
        </div>

        {showTime ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden sm:flex-row sm:items-stretch">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              {calendarBody}
            </div>
            <div
              className={cn(
                "flex min-h-0 w-full max-w-full shrink-0 flex-col overflow-hidden border-t border-sky-100 bg-sky-50/30 px-2 py-2 sm:h-full sm:max-h-full sm:self-stretch sm:border-t-0 sm:border-l",
                "max-h-[min(55vh,480px)] sm:max-h-full",
                mode === "range"
                  ? "sm:w-auto sm:min-w-[19rem] sm:max-w-[28rem]"
                  : "sm:w-[12.5rem]",
              )}
            >
              <p className="shrink-0 text-[0.65rem] font-semibold uppercase tracking-wide text-sky-800/85">
                Time
              </p>
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden pt-1">
                {mode === "single" ? (
                  <TimePicker
                    value={selectedDate}
                    onChange={(d) => onDateChange?.(d)}
                    format={timeFormat}
                    disabled={disabled}
                    className="min-h-0 flex-1"
                  />
                ) : (
                  <div className="flex min-h-0 flex-1 flex-row items-stretch gap-2 sm:gap-3">
                    <div className="flex min-h-0 min-w-0 flex-1 flex-col space-y-1 overflow-hidden">
                      <p className="shrink-0 text-[0.6rem] font-semibold uppercase tracking-wide text-sky-800/70">
                        Start time
                      </p>
                      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                        <TimePicker
                          value={selectedRange?.from}
                          onChange={(d) => {
                            const from = selectedRange?.from;
                            if (!from) return;
                            onRangeChange?.({
                              ...selectedRange,
                              from: mergeWallClock(from, d),
                            });
                          }}
                          format={timeFormat}
                          disabled={disabled || !selectedRange?.from}
                          className="min-h-0 flex-1"
                        />
                      </div>
                    </div>
                    <div className="flex min-h-0 min-w-0 flex-1 flex-col space-y-1 overflow-hidden border-l border-sky-100/90 pl-2 sm:pl-3">
                      <p className="shrink-0 text-[0.6rem] font-semibold uppercase tracking-wide text-sky-800/70">
                        End time
                      </p>
                      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                        <TimePicker
                          value={selectedRange?.to}
                          onChange={(d) => {
                            const to = selectedRange?.to;
                            if (!to) return;
                            onRangeChange?.({
                              ...selectedRange,
                              to: mergeWallClock(to, d),
                            });
                          }}
                          format={timeFormat}
                          disabled={disabled || !selectedRange?.to}
                          className="min-h-0 flex-1"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          calendarBody
        )}

        {renderSummaryRow(surface)}
        {renderManualGregorianOtp(surface)}
      </div>
    );
  };

  const triggerContent = (
    <Button
      type="button"
      variant="outline"
      className={cn(
        "h-9 w-full justify-between gap-1.5 rounded-lg border-sky-200/90 bg-white px-2 text-left text-sm font-normal shadow-sm hover:border-sky-300 hover:bg-sky-50/40",
        !displayDate && "text-muted-foreground",
        className,
      )}
      disabled={disabled}
    >
      <span className="min-w-0 truncate">{formatDisplayText()}</span>
      <div className="flex shrink-0 items-center gap-1">
        {showClear && (selectedDate || selectedRange?.from) && (
          <span
            role="button"
            tabIndex={0}
            className="inline-flex rounded p-0.5 text-muted-foreground hover:bg-sky-100 hover:text-slate-800"
            onClick={handleClear}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleClear(e as unknown as React.MouseEvent);
              }
            }}
          >
            <X className="h-3.5 w-3.5" />
          </span>
        )}
        <CalendarIcon className="h-3.5 w-3.5 text-[#2C5282]/80" />
      </div>
    </Button>
  );

  if (displayMode === "modal") {
    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>{triggerButton || triggerContent}</DialogTrigger>
        <DraggableDialogContent
          open={isOpen}
          showCloseButton={modalConfig?.showCloseButton ?? true}
          defaultWidth={modalDefaults.defaultWidth}
          defaultHeight={modalDefaults.defaultHeight}
          minWidth={modalDefaults.minWidth}
          minHeight={modalDefaults.minHeight}
          className={cn(
            "gap-0 overflow-hidden border-sky-200/80 bg-transparent p-0 shadow-2xl",
            modalConfig?.className,
          )}
        >
          <DialogTitle className="sr-only">
            {showTime
              ? mode === "range"
                ? "Select date and time range"
                : "Select date and time"
              : mode === "single"
                ? "Select date"
                : "Select date range"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {showTime
              ? "Choose dates on the calendar and set times in the panel on the right."
              : "Choose a date using the calendar and optional sidebar shortcuts."}
          </DialogDescription>
          {renderPickerShell("modal")}
        </DraggableDialogContent>
      </Dialog>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>{triggerButton || triggerContent}</PopoverTrigger>
      <PopoverContent
        className={cn(
          "border-0 bg-transparent p-0 shadow-none",
          popoverConfig?.className,
        )}
        style={{ width: popoverWidth, maxWidth: popoverWidth }}
        align={popoverConfig?.align ?? "start"}
        side={popoverConfig?.side}
        sideOffset={popoverConfig?.sideOffset ?? 4}
      >
        <div className="pb-1">{renderPickerShell("popover")}</div>
        {(popoverConfig?.showDoneButton ?? true) && (
          <div className="flex justify-end px-0.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={cn(
                "h-7 rounded-full border-sky-200 bg-white px-3 text-xs",
                classNames?.doneButton,
                popoverConfig?.doneButtonClassName,
              )}
              onClick={() => setIsOpen(false)}
            >
              Done
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Alias for `EthioDatePicker`. */
export const DatePicker = EthioDatePicker;

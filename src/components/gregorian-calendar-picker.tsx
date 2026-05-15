"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "../ui/button";
import { ScrollArea } from "../ui/scroll-area";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
  format,
  isSameDay,
  isWithinInterval,
  subDays,
} from "date-fns";
import { cn } from "../lib/utils";
import {
  ETHIOPIAN_DAYS,
  ETHIOPIAN_MONTHS,
  ETHIOPIAN_MONTHS_EN,
  addEthiopianMonths,
  ethiopianToGregorian,
  getDaysInEthiopianMonth,
  gregorianToEthiopian,
  type EthiopianDate,
} from "./utils/ethiopian-calendar";

interface GregorianCalendarPickerProps {
  selectedDate?: Date;
  onSelectDate?: (date: Date) => void;
  selectedRange?: { from?: Date; to?: Date };
  onSelectRange?: (range: { from?: Date; to?: Date }) => void;
  mode?: "single" | "range";
  currentMonth?: Date;
  onMonthChange?: (date: Date) => void;
  showEthiopianInCells?: boolean;
  /** When `"ethiopian"`, decade/year/month rails follow the Ethiopian calendar. */
  navigationCalendar?: "gregorian" | "ethiopian";
  showNavigationRail?: boolean;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const primary = "bg-[#2C5282] text-white shadow-sm";
const primaryRing = "ring-1 ring-[#2C5282]/30 ring-offset-0";
const railBtn =
  "h-7 w-full rounded-full px-1.5 text-[0.65rem] font-medium leading-none transition-colors";
const railBtnActive = cn(primary, "hover:bg-[#234468]");
const railBtnIdle =
  "border border-sky-200/80 bg-white text-slate-700 hover:bg-sky-50";

function clampDay(year: number, monthIndex: number, day: number) {
  const last = new Date(year, monthIndex + 1, 0).getDate();
  return Math.min(day, last);
}

type GregorianGridCell = { day: Date; outside: boolean };

function buildWeeks(monthDate: Date): GregorianGridCell[][] {
  const monthStart = startOfMonth(monthDate);
  const monthEnd = endOfMonth(monthDate);
  const firstDow = monthStart.getDay();
  const cells: GregorianGridCell[] = [];

  for (let i = firstDow; i > 0; i--) {
    cells.push({ day: subDays(monthStart, i), outside: true });
  }
  for (const day of eachDayOfInterval({ start: monthStart, end: monthEnd })) {
    cells.push({ day, outside: false });
  }
  let tail = addDays(monthEnd, 1);
  while (cells.length % 7 !== 0) {
    cells.push({ day: tail, outside: true });
    tail = addDays(tail, 1);
  }

  const weeks: GregorianGridCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

function monthTitle(anchor: Date) {
  const eth = gregorianToEthiopian(
    new Date(anchor.getFullYear(), anchor.getMonth(), 15),
  );
  return {
    ethiopian: `${ETHIOPIAN_MONTHS[eth.month - 1]} ${eth.year}`,
    gregorian: `${MONTHS[anchor.getMonth()]} ${anchor.getFullYear()}`,
  };
}

function ethiopianMonthTitle(ethYear: number, ethMonth: number) {
  const mid = ethiopianToGregorian({ year: ethYear, month: ethMonth, day: 15 });
  return {
    ethiopian: `${ETHIOPIAN_MONTHS[ethMonth - 1]} ${ethYear}`,
    gregorian: `${MONTHS[mid.getMonth()]} ${mid.getFullYear()}`,
  };
}

interface EthiopianMonthGridProps {
  viewYear: number;
  viewMonth: number;
  mode: "single" | "range";
  selectedDate?: Date;
  onSelectDate?: (date: Date) => void;
  selectedRange?: { from?: Date; to?: Date };
  onSelectRange?: (range: { from?: Date; to?: Date }) => void;
  showGregorianInCells?: boolean;
  onMonthChange?: (anchor: Date) => void;
  className?: string;
}

function EthiopianMonthGrid({
  viewYear,
  viewMonth,
  mode,
  selectedDate,
  onSelectDate,
  selectedRange,
  onSelectRange,
  showGregorianInCells = true,
  onMonthChange,
  className,
}: EthiopianMonthGridProps) {
  const cells = useMemo(() => {
    const g1 = ethiopianToGregorian({ year: viewYear, month: viewMonth, day: 1 });
    const firstDow = g1.getDay();
    const list: { g: Date; outside: boolean }[] = [];
    for (let i = firstDow; i > 0; i--) {
      list.push({ g: subDays(g1, i), outside: true });
    }
    const n = getDaysInEthiopianMonth(viewYear, viewMonth);
    for (let d = 1; d <= n; d++) {
      list.push({
        g: ethiopianToGregorian({ year: viewYear, month: viewMonth, day: d }),
        outside: false,
      });
    }
    let tail = addDays(
      ethiopianToGregorian({ year: viewYear, month: viewMonth, day: n }),
      1,
    );
    while (list.length % 7 !== 0) {
      list.push({ g: tail, outside: true });
      tail = addDays(tail, 1);
    }
    return list;
  }, [viewYear, viewMonth]);

  const handleDateSelect = (g: Date) => {
    if (mode === "single") {
      onSelectDate?.(g);
    } else if (mode === "range") {
      const range = selectedRange || {};
      if (!range.from || (range.from && range.to)) {
        onSelectRange?.({ from: g, to: undefined });
      } else {
        if (g < range.from) {
          onSelectRange?.({ from: g, to: range.from });
        } else {
          onSelectRange?.({ from: range.from, to: g });
        }
      }
    }
  };

  const isDateInRange = (g: Date): boolean => {
    if (!selectedRange?.from || !selectedRange?.to) return false;
    return g >= selectedRange.from && g <= selectedRange.to;
  };

  const isRangeStart = (g: Date): boolean => {
    if (!selectedRange?.from) return false;
    return isSameDay(g, selectedRange.from);
  };

  const isRangeEnd = (g: Date): boolean => {
    if (!selectedRange?.to) return false;
    return isSameDay(g, selectedRange.to);
  };

  const onCellClick = (g: Date, outside: boolean) => {
    if (outside) {
      const e = gregorianToEthiopian(g);
      onMonthChange?.(
        ethiopianToGregorian({ year: e.year, month: e.month, day: 1 }),
      );
    }
    handleDateSelect(g);
  };

  return (
    <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", className)}>
      <div className="grid shrink-0 grid-cols-7 gap-0.5">
        {WEEKDAYS.map((day, i) => (
          <div key={`eth-h-${viewYear}-${viewMonth}-${day}`} className="select-none pb-0.5 text-center">
            <div className="text-[0.55rem] font-medium leading-none text-sky-700/90">
              {ETHIOPIAN_DAYS[i]}
            </div>
            <div className="text-[0.6rem] font-semibold uppercase leading-none tracking-wide text-slate-500">
              {day}
            </div>
          </div>
        ))}
      </div>

      <ScrollArea
        scrollbarVariant="on-hover"
        className="min-h-0 flex-1 overflow-hidden [&_[data-slot=scroll-area-viewport]]:h-full [&_[data-slot=scroll-area-viewport]]:min-h-0"
      >
        <div className="grid grid-cols-7 gap-0.5 pb-0.5 pr-1.5">
          {cells.map((cell, idx) => {
            const e = gregorianToEthiopian(cell.g);
            const isSelected =
              mode === "single"
                ? !!(selectedDate && isSameDay(cell.g, selectedDate))
                : isRangeStart(cell.g) || isRangeEnd(cell.g);
            const inRange = isDateInRange(cell.g);

            return (
              <button
                key={`${cell.g.toISOString()}-${idx}`}
                type="button"
                onClick={() => onCellClick(cell.g, cell.outside)}
                className={cn(
                  "group relative flex aspect-square min-h-8 flex-col rounded-md border text-left transition-colors",
                  cell.outside
                    ? "border-sky-100/70 bg-slate-50/70 text-slate-400 hover:border-sky-200/80 hover:bg-slate-100/80"
                    : "border-sky-200/90 bg-white hover:border-sky-300 hover:bg-sky-50/40",
                  inRange && !isSelected && "border-sky-200 bg-sky-100/70",
                  isSelected &&
                    cn(
                      primary,
                      primaryRing,
                      "border-transparent hover:bg-[#234468]",
                    ),
                )}
              >
                {showGregorianInCells && (
                  <span
                    className={cn(
                      "absolute right-1 top-0.5 text-[0.55rem] font-medium tabular-nums leading-none",
                      isSelected
                        ? "text-white/90"
                        : cell.outside
                          ? "text-slate-400"
                          : "text-sky-700/85",
                    )}
                  >
                    {cell.g.getDate()}
                  </span>
                )}
                <span
                  className={cn(
                    "mt-auto px-1 pb-1 text-sm font-semibold tabular-nums leading-none",
                    isSelected ? "text-white" : cell.outside ? "text-slate-400" : "text-slate-800",
                  )}
                >
                  {e.day}
                </span>
              </button>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}

interface GregorianMonthGridProps {
  anchorMonth: Date;
  mode: "single" | "range";
  selectedDate?: Date;
  onSelectDate?: (date: Date) => void;
  selectedRange?: { from?: Date; to?: Date };
  onSelectRange?: (range: { from?: Date; to?: Date }) => void;
  showEthiopianInCells?: boolean;
  /** Which calendar gets the large bottom number when dual cells are shown. */
  dualCellPrimary?: "gregorian" | "ethiopian";
  onMonthChange?: (anchor: Date) => void;
  className?: string;
}

function GregorianMonthGrid({
  anchorMonth,
  mode,
  selectedDate,
  onSelectDate,
  selectedRange,
  onSelectRange,
  showEthiopianInCells = false,
  dualCellPrimary = "ethiopian",
  onMonthChange,
  className,
}: GregorianMonthGridProps) {
  const weeks = useMemo(() => buildWeeks(anchorMonth), [anchorMonth]);

  const handleDateSelect = (day: Date) => {
    if (mode === "single") {
      onSelectDate?.(day);
    } else if (mode === "range") {
      const range = selectedRange || {};
      if (!range.from || (range.from && range.to)) {
        onSelectRange?.({ from: day, to: undefined });
      } else {
        if (day < range.from) {
          onSelectRange?.({ from: day, to: range.from });
        } else {
          onSelectRange?.({ from: range.from, to: day });
        }
      }
    }
  };

  const onCellClick = (day: Date, outside: boolean) => {
    if (outside) {
      onMonthChange?.(startOfMonth(day));
    }
    handleDateSelect(day);
  };

  const isDateInRange = (day: Date): boolean => {
    if (!selectedRange?.from || !selectedRange?.to) return false;
    return isWithinInterval(day, {
      start: selectedRange.from,
      end: selectedRange.to,
    });
  };

  const isRangeStart = (day: Date): boolean => {
    if (!selectedRange?.from) return false;
    return isSameDay(day, selectedRange.from);
  };

  const isRangeEnd = (day: Date): boolean => {
    if (!selectedRange?.to) return false;
    return isSameDay(day, selectedRange.to);
  };

  return (
    <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", className)}>
      <div className="grid shrink-0 grid-cols-7 gap-0.5">
        {WEEKDAYS.map((day, i) => (
          <div key={`${anchorMonth.toISOString()}-${day}`} className="select-none pb-0.5 text-center">
            <div className="text-[0.55rem] font-medium leading-none text-sky-700/90">
              {ETHIOPIAN_DAYS[i]}
            </div>
            <div className="text-[0.6rem] font-semibold uppercase leading-none tracking-wide text-slate-500">
              {day}
            </div>
          </div>
        ))}
      </div>

      <ScrollArea
        scrollbarVariant="on-hover"
        className="min-h-0 flex-1 overflow-hidden [&_[data-slot=scroll-area-viewport]]:h-full [&_[data-slot=scroll-area-viewport]]:min-h-0"
      >
        <div className="space-y-0.5 pb-0.5 pr-1.5">
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="grid grid-cols-7 gap-0.5">
              {week.map((cell, dayIndex) => {
                const { day, outside } = cell;
                const isSelected =
                  mode === "single"
                    ? !!(selectedDate && isSameDay(day, selectedDate))
                    : isRangeStart(day) || isRangeEnd(day);

                const inRange = isDateInRange(day);
                const eth = gregorianToEthiopian(day);

                return (
                  <button
                    key={`${day.toISOString()}-${outside}-${dayIndex}`}
                    type="button"
                    onClick={() => onCellClick(day, outside)}
                    className={cn(
                      "group relative flex aspect-square min-h-8 flex-col rounded-md border text-left transition-colors",
                      outside
                        ? "border-sky-100/70 bg-slate-50/70 text-slate-400 hover:border-sky-200/80 hover:bg-slate-100/80"
                        : "border-sky-200/90 bg-white hover:border-sky-300 hover:bg-sky-50/40",
                      inRange && !isSelected && "border-sky-200 bg-sky-100/70",
                      isSelected &&
                        cn(
                          primary,
                          primaryRing,
                          "border-transparent hover:bg-[#234468]",
                        ),
                    )}
                  >
                    {showEthiopianInCells && (
                      <span
                        className={cn(
                          "absolute right-1 top-0.5 text-[0.55rem] font-medium tabular-nums leading-none",
                          isSelected
                            ? "text-white/90"
                            : outside
                              ? "text-slate-400"
                              : "text-sky-700/85",
                        )}
                      >
                        {dualCellPrimary === "gregorian" ? eth.day : day.getDate()}
                      </span>
                    )}
                    <span
                      className={cn(
                        "mt-auto px-1 pb-1 text-sm font-semibold tabular-nums leading-none",
                        isSelected
                          ? "text-white"
                          : outside
                            ? "text-slate-400"
                            : "text-slate-800",
                      )}
                    >
                      {showEthiopianInCells
                        ? dualCellPrimary === "gregorian"
                          ? day.getDate()
                          : eth.day
                        : day.getDate()}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

export function GregorianCalendarPicker({
  selectedDate,
  onSelectDate,
  selectedRange,
  onSelectRange,
  mode = "single",
  currentMonth = new Date(),
  onMonthChange,
  showEthiopianInCells = false,
  navigationCalendar = "gregorian",
  showNavigationRail = true,
}: GregorianCalendarPickerProps) {
  const y = currentMonth.getFullYear();

  const ethFromAnchor = useMemo(() => {
    if (navigationCalendar === "gregorian") {
      return gregorianToEthiopian(
        new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1),
      );
    }
    return gregorianToEthiopian(currentMonth);
  }, [currentMonth, navigationCalendar]);

  const [activeDecade, setActiveDecade] = useState(() => Math.floor(y / 10) * 10);
  const [activeEthDecade, setActiveEthDecade] = useState(() => {
    const e = gregorianToEthiopian(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1),
    );
    return Math.floor(e.year / 10) * 10;
  });

  useEffect(() => {
    if (navigationCalendar === "gregorian") {
      setActiveDecade(Math.floor(currentMonth.getFullYear() / 10) * 10);
    } else {
      const e = gregorianToEthiopian(currentMonth);
      setActiveEthDecade(Math.floor(e.year / 10) * 10);
    }
  }, [currentMonth, navigationCalendar]);

  const nextMonthDate = addMonths(currentMonth, 1);
  const showTwoMonths = mode === "range";

  const ethRangeLeft = useMemo(
    () =>
      ({
        year: ethFromAnchor.year,
        month: ethFromAnchor.month,
        day: 1,
      }) as EthiopianDate,
    [ethFromAnchor.year, ethFromAnchor.month],
  );
  const ethRangeRight = useMemo(
    () => addEthiopianMonths(ethRangeLeft, 1),
    [ethRangeLeft],
  );

  const decadeOptions = useMemo(() => {
    const center = Math.floor(currentMonth.getFullYear() / 10) * 10;
    const list: number[] = [];
    for (let d = center - 30; d <= center + 40; d += 10) {
      list.push(d);
    }
    return list;
  }, [currentMonth.getFullYear()]);

  const decadeOptionsEth = useMemo(() => {
    const e =
      navigationCalendar === "gregorian"
        ? gregorianToEthiopian(
            new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1),
          )
        : gregorianToEthiopian(currentMonth);
    const center = Math.floor(e.year / 10) * 10;
    const list: number[] = [];
    for (let d = center - 30; d <= center + 40; d += 10) {
      list.push(d);
    }
    return list;
  }, [currentMonth, navigationCalendar]);

  const setMonthPreserve = (monthIndex: number) => {
    const d = clampDay(
      currentMonth.getFullYear(),
      monthIndex,
      currentMonth.getDate(),
    );
    onMonthChange?.(
      new Date(currentMonth.getFullYear(), monthIndex, d),
    );
  };

  const setYearPreserve = (year: number) => {
    const d = clampDay(year, currentMonth.getMonth(), currentMonth.getDate());
    onMonthChange?.(new Date(year, currentMonth.getMonth(), d));
  };

  const shiftMonth = (delta: number) => {
    if (navigationCalendar === "gregorian") {
      const newDate = new Date(currentMonth);
      newDate.setMonth(newDate.getMonth() + delta);
      onMonthChange?.(newDate);
      return;
    }
    const eth = gregorianToEthiopian(currentMonth);
    const shifted = addEthiopianMonths(
      { year: eth.year, month: eth.month, day: 1 },
      delta,
    );
    onMonthChange?.(ethiopianToGregorian(shifted));
  };

  const ethYear = ethFromAnchor.year;

  const setEthYearPreserve = (year: number) => {
    const d = Math.min(
      ethFromAnchor.day,
      getDaysInEthiopianMonth(year, ethFromAnchor.month),
    );
    onMonthChange?.(
      ethiopianToGregorian({ year, month: ethFromAnchor.month, day: d }),
    );
  };

  const setEthMonthPreserve = (monthIndex: number) => {
    const month = monthIndex + 1;
    const d = Math.min(
      ethFromAnchor.day,
      getDaysInEthiopianMonth(ethYear, month),
    );
    onMonthChange?.(
      ethiopianToGregorian({ year: ethYear, month, day: d }),
    );
  };

  const railColumnClass =
    "flex min-h-0 min-w-0 w-[4.75rem] flex-col self-stretch overflow-hidden sm:w-[4.85rem]";
  const railScrollClass =
    "min-h-0 flex-1 overflow-hidden [&_[data-slot=scroll-area-viewport]]:h-full [&_[data-slot=scroll-area-viewport]]:min-h-0";

  const rail = showNavigationRail && (
    <div className="flex h-full min-h-0 w-max max-w-[min(100%,15rem)] shrink-0 gap-1 border-r border-sky-100 pr-1 sm:mr-1">
      {navigationCalendar === "gregorian" ? (
        <>
          <div className={railColumnClass}>
            <div className="flex shrink-0 items-center justify-between gap-0">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0 rounded-full text-slate-600 hover:bg-sky-50"
                onClick={() => setActiveDecade((d) => d - 10)}
                aria-label="Previous decades"
              >
                <ChevronLeft className="h-3 w-3" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0 rounded-full text-slate-600 hover:bg-sky-50"
                onClick={() => setActiveDecade((d) => d + 10)}
                aria-label="Next decades"
              >
                <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
            <div className="shrink-0 text-center">
              <p className="text-[0.55rem] font-medium uppercase tracking-wide text-sky-600/90">
                Decade
              </p>
              <p className="text-[0.55rem] leading-none text-muted-foreground">ዓመታት</p>
            </div>
            <ScrollArea scrollbarVariant="on-hover" className={railScrollClass}>
              <div className="flex flex-col gap-0.5 pr-1.5 pb-1">
                {decadeOptions.map((start) => {
                  const active = activeDecade === start;
                  const containsViewYear = Math.floor(y / 10) * 10 === start;
                  return (
                    <button
                      key={start}
                      type="button"
                      onClick={() => {
                        setActiveDecade(start);
                        const ny = Math.min(Math.max(y, start), start + 9);
                        setYearPreserve(ny);
                      }}
                      className={cn(
                        railBtn,
                        active
                          ? railBtnActive
                          : cn(
                              railBtnIdle,
                              containsViewYear &&
                                "border-[#2C5282]/35 bg-sky-50/80 text-[#2C5282]",
                            ),
                      )}
                    >
                      {start}&rsquo;s
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>

          <div className={cn(railColumnClass, "w-12")}>
            <div className="h-6 shrink-0" aria-hidden />
            <div className="shrink-0 text-center">
              <p className="text-[0.55rem] font-medium uppercase tracking-wide text-sky-600/90">
                Year
              </p>
              <p className="text-[0.55rem] leading-none text-muted-foreground">ዓመት</p>
            </div>
            <ScrollArea scrollbarVariant="on-hover" className={railScrollClass}>
              <div className="flex flex-col gap-0.5 pr-1.5 pb-1">
                {Array.from({ length: 10 }, (_, i) => activeDecade + i).map((year) => {
                  const selected = year === y;
                  return (
                    <button
                      key={year}
                      type="button"
                      onClick={() => setYearPreserve(year)}
                      className={cn(railBtn, selected ? railBtnActive : railBtnIdle)}
                    >
                      {year}
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>

          <div className={cn(railColumnClass, "w-[4.75rem]")}>
            <div className="h-6 shrink-0" aria-hidden />
            <div className="shrink-0 text-center">
              <p className="text-[0.55rem] font-medium uppercase tracking-wide text-sky-600/90">
                Month
              </p>
              <p className="text-[0.55rem] leading-none text-muted-foreground">ወር</p>
            </div>
            <ScrollArea scrollbarVariant="on-hover" className={railScrollClass}>
              <div className="flex flex-col gap-0.5 pr-1.5 pb-1">
                {MONTHS.map((label, idx) => {
                  const selected = idx === currentMonth.getMonth();
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setMonthPreserve(idx)}
                      className={cn(
                        railBtn,
                        "px-1",
                        selected ? railBtnActive : railBtnIdle,
                      )}
                      title={label}
                    >
                      <span className="block truncate">{label.slice(0, 3)}</span>
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
        </>
      ) : (
        <>
          <div className={railColumnClass}>
            <div className="flex shrink-0 items-center justify-between gap-0">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0 rounded-full text-slate-600 hover:bg-sky-50"
                onClick={() => setActiveEthDecade((d) => d - 10)}
                aria-label="Previous decades (Ethiopian)"
              >
                <ChevronLeft className="h-3 w-3" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0 rounded-full text-slate-600 hover:bg-sky-50"
                onClick={() => setActiveEthDecade((d) => d + 10)}
                aria-label="Next decades (Ethiopian)"
              >
                <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
            <div className="shrink-0 text-center">
              <p className="text-[0.55rem] font-medium uppercase tracking-wide text-sky-600/90">
                Decade
              </p>
              <p className="text-[0.55rem] leading-none text-muted-foreground">ዓመታት</p>
            </div>
            <ScrollArea scrollbarVariant="on-hover" className={railScrollClass}>
              <div className="flex flex-col gap-0.5 pr-1.5 pb-1">
                {decadeOptionsEth.map((start) => {
                  const active = activeEthDecade === start;
                  const containsViewYear = Math.floor(ethYear / 10) * 10 === start;
                  return (
                    <button
                      key={start}
                      type="button"
                      onClick={() => {
                        setActiveEthDecade(start);
                        const ny = Math.min(Math.max(ethYear, start), start + 9);
                        setEthYearPreserve(ny);
                      }}
                      className={cn(
                        railBtn,
                        active
                          ? railBtnActive
                          : cn(
                              railBtnIdle,
                              containsViewYear &&
                                "border-[#2C5282]/35 bg-sky-50/80 text-[#2C5282]",
                            ),
                      )}
                    >
                      {start}&rsquo;s
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>

          <div className={cn(railColumnClass, "w-12")}>
            <div className="h-6 shrink-0" aria-hidden />
            <div className="shrink-0 text-center">
              <p className="text-[0.55rem] font-medium uppercase tracking-wide text-sky-600/90">
                Year
              </p>
              <p className="text-[0.55rem] leading-none text-muted-foreground">ዓመት</p>
            </div>
            <ScrollArea scrollbarVariant="on-hover" className={railScrollClass}>
              <div className="flex flex-col gap-0.5 pr-1.5 pb-1">
                {Array.from({ length: 10 }, (_, i) => activeEthDecade + i).map((year) => {
                  const selected = year === ethYear;
                  return (
                    <button
                      key={year}
                      type="button"
                      onClick={() => setEthYearPreserve(year)}
                      className={cn(railBtn, selected ? railBtnActive : railBtnIdle)}
                    >
                      {year}
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>

          <div className={cn(railColumnClass, "w-[4.75rem]")}>
            <div className="h-6 shrink-0" aria-hidden />
            <div className="shrink-0 text-center">
              <p className="text-[0.55rem] font-medium uppercase tracking-wide text-sky-600/90">
                Month
              </p>
              <p className="text-[0.55rem] leading-none text-muted-foreground">ወር</p>
            </div>
            <ScrollArea scrollbarVariant="on-hover" className={railScrollClass}>
              <div className="flex flex-col gap-0.5 pr-1.5 pb-1">
                {ETHIOPIAN_MONTHS.map((label, idx) => {
                  const selected = idx + 1 === ethFromAnchor.month;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setEthMonthPreserve(idx)}
                      className={cn(
                        railBtn,
                        "px-1",
                        selected ? railBtnActive : railBtnIdle,
                      )}
                      title={ETHIOPIAN_MONTHS_EN[idx]}
                    >
                      <span className="block truncate">{label.slice(0, 3)}</span>
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
        </>
      )}
    </div>
  );

  const ethHeader = gregorianToEthiopian(
    new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 15),
  );

  const singleEthiopianHeader = ethiopianMonthTitle(
    ethFromAnchor.year,
    ethFromAnchor.month,
  );

  const leftTitle = monthTitle(currentMonth);
  const rightTitle = monthTitle(nextMonthDate);
  const leftTitleEthiopianNav = ethiopianMonthTitle(
    ethRangeLeft.year,
    ethRangeLeft.month,
  );
  const rightTitleEthiopianNav = ethiopianMonthTitle(
    ethRangeRight.year,
    ethRangeRight.month,
  );

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 gap-0">
      {rail}
      {showTwoMonths ? (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col pl-2">
          <div className="mb-1 flex shrink-0 flex-wrap items-center justify-between gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => shiftMonth(-1)}
              className="h-7 w-7 shrink-0 rounded-full text-slate-600 hover:bg-sky-50"
              aria-label="Previous months"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-center text-[0.65rem] font-semibold leading-tight sm:text-xs">
              {navigationCalendar === "gregorian" ? (
                <>
                  <span className="text-[#2C5282]">
                    {leftTitle.ethiopian}
                    <span className="text-muted-foreground"> · </span>
                    {leftTitle.gregorian}
                  </span>
                  <span className="hidden text-slate-300 sm:inline">|</span>
                  <span className="text-[#2C5282]">
                    {rightTitle.ethiopian}
                    <span className="text-muted-foreground"> · </span>
                    {rightTitle.gregorian}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[#2C5282]">
                    {leftTitleEthiopianNav.ethiopian}
                    <span className="text-muted-foreground"> · </span>
                    {leftTitleEthiopianNav.gregorian}
                  </span>
                  <span className="hidden text-slate-300 sm:inline">|</span>
                  <span className="text-[#2C5282]">
                    {rightTitleEthiopianNav.ethiopian}
                    <span className="text-muted-foreground"> · </span>
                    {rightTitleEthiopianNav.gregorian}
                  </span>
                </>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => shiftMonth(1)}
              className="h-7 w-7 shrink-0 rounded-full text-slate-600 hover:bg-sky-50"
              aria-label="Next months"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
            {navigationCalendar === "gregorian" ? (
              <>
                <GregorianMonthGrid
                  anchorMonth={currentMonth}
                  mode={mode}
                  selectedDate={selectedDate}
                  onSelectDate={onSelectDate}
                  selectedRange={selectedRange}
                  onSelectRange={onSelectRange}
                  showEthiopianInCells={showEthiopianInCells}
                  dualCellPrimary="gregorian"
                  onMonthChange={onMonthChange}
                />
                <GregorianMonthGrid
                  anchorMonth={nextMonthDate}
                  mode={mode}
                  selectedDate={selectedDate}
                  onSelectDate={onSelectDate}
                  selectedRange={selectedRange}
                  onSelectRange={onSelectRange}
                  showEthiopianInCells={showEthiopianInCells}
                  dualCellPrimary="gregorian"
                  onMonthChange={onMonthChange}
                  className="border-t border-sky-100 pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0"
                />
              </>
            ) : (
              <>
                <EthiopianMonthGrid
                  viewYear={ethRangeLeft.year}
                  viewMonth={ethRangeLeft.month}
                  mode={mode}
                  selectedDate={selectedDate}
                  onSelectDate={onSelectDate}
                  selectedRange={selectedRange}
                  onSelectRange={onSelectRange}
                  showGregorianInCells
                  onMonthChange={onMonthChange}
                />
                <EthiopianMonthGrid
                  viewYear={ethRangeRight.year}
                  viewMonth={ethRangeRight.month}
                  mode={mode}
                  selectedDate={selectedDate}
                  onSelectDate={onSelectDate}
                  selectedRange={selectedRange}
                  onSelectRange={onSelectRange}
                  showGregorianInCells
                  onMonthChange={onMonthChange}
                  className="border-t border-sky-100 pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0"
                />
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col space-y-1.5 pl-2">
          <div className="flex shrink-0 items-start justify-between gap-1.5">
            <div>
              <p className="text-[0.6rem] font-medium uppercase tracking-wide text-sky-700/80">
                Calendar
              </p>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0">
                {navigationCalendar === "gregorian" ? (
                  <>
                    <span className="text-xs font-semibold text-[#2C5282]">
                      {ETHIOPIAN_MONTHS[ethHeader.month - 1]} {ethHeader.year}
                    </span>
                    <span className="text-muted-foreground text-xs">·</span>
                    <span className="text-xs font-semibold text-slate-800">
                      {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-xs font-semibold text-[#2C5282]">
                      {singleEthiopianHeader.ethiopian}
                    </span>
                    <span className="text-muted-foreground text-xs">·</span>
                    <span className="text-xs font-semibold text-slate-800">
                      {singleEthiopianHeader.gregorian}
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-sky-200/90 bg-sky-50/50 p-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => shiftMonth(-1)}
                className="h-7 w-7 rounded-full text-slate-600 hover:bg-white"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => shiftMonth(1)}
                className="h-7 w-7 rounded-full text-slate-600 hover:bg-white"
                aria-label="Next month"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {navigationCalendar === "gregorian" ? (
            <GregorianMonthGrid
              anchorMonth={currentMonth}
              mode={mode}
              selectedDate={selectedDate}
              onSelectDate={onSelectDate}
              selectedRange={selectedRange}
              onSelectRange={onSelectRange}
              showEthiopianInCells={showEthiopianInCells}
              dualCellPrimary="gregorian"
              onMonthChange={onMonthChange}
            />
          ) : (
            <EthiopianMonthGrid
              viewYear={ethFromAnchor.year}
              viewMonth={ethFromAnchor.month}
              mode={mode}
              selectedDate={selectedDate}
              onSelectDate={onSelectDate}
              selectedRange={selectedRange}
              onSelectRange={onSelectRange}
              showGregorianInCells
              onMonthChange={onMonthChange}
            />
          )}
        </div>
      )}
    </div>
  );
}

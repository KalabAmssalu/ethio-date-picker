"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "../ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, format, isSameDay, subDays } from "date-fns";
import { cn } from "../lib/utils";
import {
  ETHIOPIAN_DAYS,
  ETHIOPIAN_DAYS_EN,
  ETHIOPIAN_MONTHS,
  ETHIOPIAN_MONTHS_EN,
  ethiopianToGregorian,
  getDaysInEthiopianMonth,
  gregorianToEthiopian,
  type EthiopianDate,
} from "./utils/ethiopian-calendar";

interface EthiopianCalendarPickerProps {
  selectedDate?: Date;
  onSelectDate?: (date: Date) => void;
  selectedRange?: { from?: Date; to?: Date };
  onSelectRange?: (range: { from?: Date; to?: Date }) => void;
  mode?: "single" | "range";
  /** Show small Gregorian day number in each cell */
  showGregorianInCells?: boolean;
  /** Incremented from parent (e.g. “Today”) to snap the visible Ethiopian month to today without changing selection. */
  navigateToTodayKey?: number;
}

const primary = "bg-[#2C5282] text-white shadow-sm";
const primaryRing = "ring-1 ring-[#2C5282]/30 ring-offset-0";

export function EthiopianCalendarPicker({
  selectedDate,
  onSelectDate,
  selectedRange,
  onSelectRange,
  mode = "single",
  showGregorianInCells = false,
  navigateToTodayKey = 0,
}: EthiopianCalendarPickerProps) {
  const selectedG = selectedDate ?? selectedRange?.from;

  const [viewEth, setViewEth] = useState<EthiopianDate>(() =>
    gregorianToEthiopian(selectedG ?? new Date()),
  );

  useEffect(() => {
    const g = selectedDate ?? selectedRange?.from;
    if (!g) return;
    setViewEth(gregorianToEthiopian(g));
  }, [selectedDate, selectedRange?.from]);

  useEffect(() => {
    if (!navigateToTodayKey) return;
    setViewEth(gregorianToEthiopian(new Date()));
  }, [navigateToTodayKey]);

  const cells = useMemo(() => {
    const vy = viewEth.year;
    const vm = viewEth.month;
    const g1 = ethiopianToGregorian({ year: vy, month: vm, day: 1 });
    const firstDow = g1.getDay();
    const list: { g: Date; outside: boolean }[] = [];
    for (let i = firstDow; i > 0; i--) {
      list.push({ g: subDays(g1, i), outside: true });
    }
    const n = getDaysInEthiopianMonth(vy, vm);
    for (let d = 1; d <= n; d++) {
      list.push({
        g: ethiopianToGregorian({ year: vy, month: vm, day: d }),
        outside: false,
      });
    }
    let tail = addDays(
      ethiopianToGregorian({ year: vy, month: vm, day: n }),
      1,
    );
    while (list.length % 7 !== 0) {
      list.push({ g: tail, outside: true });
      tail = addDays(tail, 1);
    }
    return list;
  }, [viewEth.year, viewEth.month]);

  const handleNextMonth = () => {
    setViewEth((e) =>
      e.month === 13
        ? { year: e.year + 1, month: 1, day: 1 }
        : { ...e, month: e.month + 1, day: 1 },
    );
  };

  const handlePrevMonth = () => {
    setViewEth((e) =>
      e.month === 1
        ? { year: e.year - 1, month: 13, day: 1 }
        : { ...e, month: e.month - 1, day: 1 },
    );
  };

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
      setViewEth({ year: e.year, month: e.month, day: 1 });
    }
    handleDateSelect(g);
  };

  return (
    <div className="min-w-0 flex-1 space-y-1.5">
      <div className="flex items-start justify-between gap-1.5">
        <div>
          <p className="text-[0.6rem] font-medium uppercase tracking-wide text-sky-700/80">
            Ethiopian calendar
          </p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0">
            <span className="text-xs font-semibold text-[#2C5282]">
              {ETHIOPIAN_MONTHS[viewEth.month - 1]} {viewEth.year}
            </span>
            <span className="text-muted-foreground text-xs">·</span>
            <span className="text-xs font-semibold text-slate-800">
              {ETHIOPIAN_MONTHS_EN[viewEth.month - 1]} {viewEth.year}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-sky-200/90 bg-sky-50/50 p-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handlePrevMonth}
            className="h-7 w-7 rounded-full text-slate-600 hover:bg-white"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleNextMonth}
            className="h-7 w-7 rounded-full text-slate-600 hover:bg-white"
            aria-label="Next month"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {ETHIOPIAN_DAYS_EN.map((day, i) => (
          <div key={day} className="select-none pb-0.5 text-center">
            <div className="text-[0.55rem] font-medium leading-none text-sky-700/90">
              {ETHIOPIAN_DAYS[i]}
            </div>
            <div className="text-[0.6rem] font-semibold uppercase leading-none tracking-wide text-slate-500">
              {day.slice(0, 3)}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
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
                  isSelected
                    ? "text-white"
                    : cell.outside
                      ? "text-slate-400"
                      : "text-slate-800",
                )}
              >
                {e.day}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

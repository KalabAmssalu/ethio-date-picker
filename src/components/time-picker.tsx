"use client";

import { Button } from "../ui/button";
import { ScrollArea, ScrollBar } from "../ui/scroll-area";
import { cn } from "../lib/utils";

interface TimePickerProps {
  value?: Date;
  onChange?: (date: Date) => void;
  format?: "12h" | "24h";
  className?: string;
  disabled?: boolean;
}

export function TimePicker({
  value,
  onChange,
  format = "24h",
  className = "",
  disabled = false,
}: TimePickerProps) {
  const currentDate = value || new Date();
  const hours =
    format === "24h" ? 24 : 12;
  const isAM = currentDate.getHours() < 12;

  const handleHourChange = (hour: number) => {
    const newDate = new Date(currentDate);
    if (format === "12h") {
      const adjustedHour = isAM ? hour : hour + 12;
      newDate.setHours(adjustedHour === 12 && !isAM ? 12 : adjustedHour);
    } else {
      newDate.setHours(hour);
    }
    onChange?.(newDate);
  };

  const handleMinuteChange = (minute: number) => {
    const newDate = new Date(currentDate);
    newDate.setMinutes(minute);
    onChange?.(newDate);
  };

  const handlePeriodChange = (period: "AM" | "PM") => {
    const newDate = new Date(currentDate);
    const hours = currentDate.getHours();
    if (period === "AM") {
      newDate.setHours(hours % 12);
    } else {
      newDate.setHours((hours % 12) + 12);
    }
    onChange?.(newDate);
  };

  const displayHours = format === "12h" ? (currentDate.getHours() % 12 || 12) : currentDate.getHours();

  const slot =
    "h-7 shrink-0 rounded-full border text-xs font-medium transition-colors sm:h-8 sm:w-full sm:min-w-10";

  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-1",
        disabled && "pointer-events-none opacity-45",
        className,
      )}
    >
      <div className="flex min-h-0 flex-1 gap-1 sm:flex-row sm:gap-1.5">
        <ScrollArea
          scrollbarVariant="on-hover"
          className="min-h-0 w-full flex-1 basis-0 sm:h-full sm:min-h-0"
        >
          <div className="flex gap-1 p-0.5 pr-1 sm:flex-col sm:gap-0.5 sm:p-0 sm:pr-1.5">
            {Array.from({ length: hours }, (_, i) =>
              format === "24h" ? i : i + 1,
            ).map((hour) => (
              <Button
                key={hour}
                size="sm"
                variant="ghost"
                disabled={disabled}
                className={cn(
                  slot,
                  "w-9 border-sky-200/90 bg-white text-xs text-slate-800 hover:bg-sky-50",
                  displayHours === hour &&
                    "border-transparent bg-[#2C5282] text-white shadow-sm hover:bg-[#234468] hover:text-white",
                )}
                onClick={() => handleHourChange(hour)}
              >
                {String(hour).padStart(2, "0")}
              </Button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" className="sm:hidden" />
        </ScrollArea>

        <ScrollArea
          scrollbarVariant="on-hover"
          className="min-h-0 w-full flex-1 basis-0 sm:h-full sm:min-h-0"
        >
          <div className="flex gap-1 p-0.5 pr-1 sm:flex-col sm:gap-0.5 sm:p-0 sm:pr-1.5">
            {Array.from({ length: 12 }, (_, i) => i * 5).map((minute) => (
              <Button
                key={minute}
                size="sm"
                variant="ghost"
                disabled={disabled}
                className={cn(
                  slot,
                  "w-9 border-sky-200/90 bg-white text-xs text-slate-800 hover:bg-sky-50",
                  currentDate.getMinutes() === minute &&
                    "border-transparent bg-[#2C5282] text-white shadow-sm hover:bg-[#234468] hover:text-white",
                )}
                onClick={() => handleMinuteChange(minute)}
              >
                {String(minute).padStart(2, "0")}
              </Button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" className="sm:hidden" />
        </ScrollArea>

        {format === "12h" && (
          <div className="flex shrink-0 gap-1 p-0.5 sm:flex-col sm:gap-0.5 sm:self-stretch sm:p-0">
            <Button
              size="sm"
              variant="ghost"
              disabled={disabled}
              className={cn(
                slot,
                "w-11 border-sky-200/90 bg-white text-xs hover:bg-sky-50",
                isAM &&
                  "border-transparent bg-[#2C5282] text-white hover:bg-[#234468] hover:text-white",
              )}
              onClick={() => handlePeriodChange("AM")}
            >
              AM
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={disabled}
              className={cn(
                slot,
                "w-11 border-sky-200/90 bg-white text-xs hover:bg-sky-50",
                !isAM &&
                  "border-transparent bg-[#2C5282] text-white hover:bg-[#234468] hover:text-white",
              )}
              onClick={() => handlePeriodChange("PM")}
            >
              PM
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

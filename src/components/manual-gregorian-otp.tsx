"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "../lib/utils";

export interface ManualGregorianOtpClassNames {
  root?: string;
  row?: string;
  label?: string;
  hint?: string;
  /** Each single-digit date box (day / month / year). */
  dateSlot?: string;
  /** Hour and minute digit boxes. */
  timeSlot?: string;
  amPmButton?: string;
  amPmButtonActive?: string;
  separator?: string;
  error?: string;
  /** Bordered footer block wrapping all manual rows (DatePicker only). */
  section?: string;
}

export interface ManualGregorianOtpRowProps {
  value?: Date;
  onApply: (date: Date) => void;
  showTime?: boolean;
  timeFormat?: "12h" | "24h";
  disabled?: boolean;
  /** Shown above the digit row, e.g. “Start” / “End”. */
  label?: string;
  classNames?: ManualGregorianOtpClassNames;
  /** @default true */
  showEnterHint?: boolean;
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function pad4(n: number) {
  return String(n).padStart(4, "0");
}

function dateToParts(
  d: Date | undefined,
  showTime: boolean,
  timeFormat: "12h" | "24h",
): { digits: string[]; isPm: boolean } {
  const digits: string[] = Array(8 + (showTime ? 4 : 0)).fill("");
  if (!d || Number.isNaN(d.getTime())) return { digits, isPm: false };

  const dd = pad2(d.getDate());
  const mm = pad2(d.getMonth() + 1);
  const yyyy = pad4(d.getFullYear());
  digits[0] = dd[0]!;
  digits[1] = dd[1]!;
  digits[2] = mm[0]!;
  digits[3] = mm[1]!;
  digits[4] = yyyy[0]!;
  digits[5] = yyyy[1]!;
  digits[6] = yyyy[2]!;
  digits[7] = yyyy[3]!;

  if (showTime) {
    let h = d.getHours();
    const isPm = h >= 12;
    if (timeFormat === "12h") {
      const h12 = h % 12 === 0 ? 12 : h % 12;
      const hs = pad2(h12);
      digits[8] = hs[0]!;
      digits[9] = hs[1]!;
    } else {
      const hs = pad2(h);
      digits[8] = hs[0]!;
      digits[9] = hs[1]!;
    }
    const mins = pad2(d.getMinutes());
    digits[10] = mins[0]!;
    digits[11] = mins[1]!;
    return { digits, isPm };
  }
  return { digits, isPm: false };
}

function parseAndBuild(
  digits: string[],
  showTime: boolean,
  timeFormat: "12h" | "24h",
  isPm: boolean,
): Date | null {
  const join = (start: number, len: number) =>
    digits.slice(start, start + len).join("");

  const dd = join(0, 2);
  const mm = join(2, 2);
  const yyyy = join(4, 4);
  if (dd.length !== 2 || mm.length !== 2 || yyyy.length !== 4) return null;
  if (!/^\d{8}$/.test(dd + mm + yyyy)) return null;

  const d = Number(dd);
  const m = Number(mm);
  const y = Number(yyyy);
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1 || y > 9999) return null;

  let hh = 0;
  let min = 0;
  if (showTime) {
    const hStr = join(8, 2);
    const mStr = join(10, 2);
    if (hStr.length !== 2 || mStr.length !== 2) return null;
    if (!/^\d{4}$/.test(hStr + mStr)) return null;
    min = Number(mStr);
    if (min > 59) return null;

    if (timeFormat === "12h") {
      let h12 = Number(hStr);
      if (h12 < 1 || h12 > 12) return null;
      if (isPm) hh = h12 === 12 ? 12 : h12 + 12;
      else hh = h12 === 12 ? 0 : h12;
    } else {
      hh = Number(hStr);
      if (hh > 23) return null;
    }
  }

  const out = new Date(y, m - 1, d, hh, min, 0, 0);
  if (
    out.getFullYear() !== y ||
    out.getMonth() !== m - 1 ||
    out.getDate() !== d
  ) {
    return null;
  }
  return out;
}

function DigitBox({
  value,
  onChange,
  onBackspaceFromEmpty,
  disabled,
  className,
  ariaLabel,
  inputRef,
  onEnter,
}: {
  value: string;
  onChange: (next: string) => void;
  onBackspaceFromEmpty: () => void;
  disabled?: boolean;
  className?: string;
  ariaLabel: string;
  inputRef: (el: HTMLInputElement | null) => void;
  onEnter: () => void;
}) {
  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      maxLength={1}
      disabled={disabled}
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => {
        const v = e.target.value.replace(/\D/g, "").slice(-1);
        onChange(v);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onEnter();
          return;
        }
        if (e.key === "Backspace" && !value) {
          e.preventDefault();
          onBackspaceFromEmpty();
        }
      }}
      className={cn(
        "h-6 w-6 rounded-md border border-sky-200/90 bg-white text-center text-sm font-semibold tabular-nums text-slate-800 shadow-sm outline-none transition-colors",
        "focus:border-[#2C5282] focus:ring-1 focus:ring-[#2C5282]/35",
        "disabled:cursor-not-allowed disabled:opacity-45",
        "placeholder:text-slate-300",
        className,
      )}
    />
  );
}

function stripSectionClass(
  c?: ManualGregorianOtpClassNames,
): Omit<ManualGregorianOtpClassNames, "section"> | undefined {
  if (!c) return undefined;
  const { section: _s, ...rest } = c;
  return rest;
}

export function ManualGregorianOtpRow({
  value,
  onApply,
  showTime = false,
  timeFormat = "24h",
  disabled = false,
  label,
  classNames,
  showEnterHint = true,
}: ManualGregorianOtpRowProps) {
  const total = 8 + (showTime ? 4 : 0);
  const [digits, setDigits] = useState<string[]>(() =>
    Array.from({ length: total }, () => ""),
  );
  const [isPm, setIsPm] = useState(false);
  const [error, setError] = useState(false);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const valueStamp =
    value == null || Number.isNaN(value.getTime())
      ? "empty"
      : String(value.getTime());

  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    const { digits: d, isPm: pm } = dateToParts(
      valueRef.current,
      showTime,
      timeFormat,
    );
    setDigits(d);
    setIsPm(pm);
  }, [valueStamp, showTime, timeFormat]);

  const focusAt = (i: number) => {
    const el = refs.current[i];
    if (el) {
      el.focus();
      el.select();
    }
  };

  const tryApply = useCallback(() => {
    const d = parseAndBuild(digits, showTime, timeFormat, isPm);
    if (!d) {
      setError(true);
      window.setTimeout(() => setError(false), 1600);
      return;
    }
    setError(false);
    onApply(d);
  }, [digits, showTime, timeFormat, isPm, onApply]);

  const setDigit = (index: number, char: string) => {
    setDigits((prev) => {
      const next = [...prev];
      next[index] = char;
      return next;
    });
    if (char && index < total - 1) {
      window.requestAnimationFrame(() => focusAt(index + 1));
    }
  };

  const bindRef = (i: number) => (el: HTMLInputElement | null) => {
    refs.current[i] = el;
  };

  const c = stripSectionClass(classNames) ?? {};

  return (
    <div className={cn("min-w-0 space-y-1", c.root)}>
      {label ? (
        <p className={cn("text-[0.6rem] font-semibold text-sky-800/85", c.label)}>
          {label}
        </p>
      ) : null}
      <div className={cn("flex flex-wrap items-center gap-y-1", c.row)}>
        <span className="mr-1 text-[0.55rem] font-medium uppercase tracking-wide text-slate-500">
          DD
        </span>
        <DigitBox
          value={digits[0] ?? ""}
          onChange={(v) => setDigit(0, v)}
          onBackspaceFromEmpty={() => {}}
          disabled={disabled}
          className={c.dateSlot}
          ariaLabel="Day tens"
          inputRef={bindRef(0)}
          onEnter={tryApply}
        />
        <DigitBox
          value={digits[1] ?? ""}
          onChange={(v) => setDigit(1, v)}
          onBackspaceFromEmpty={() => focusAt(0)}
          disabled={disabled}
          className={c.dateSlot}
          ariaLabel="Day ones"
          inputRef={bindRef(1)}
          onEnter={tryApply}
        />
        <span className={cn("mx-0.5 text-slate-400", c.separator)}>/</span>
        <span className="mr-1 text-[0.55rem] font-medium uppercase tracking-wide text-slate-500">
          MM
        </span>
        <DigitBox
          value={digits[2] ?? ""}
          onChange={(v) => setDigit(2, v)}
          onBackspaceFromEmpty={() => focusAt(1)}
          disabled={disabled}
          className={c.dateSlot}
          ariaLabel="Month tens"
          inputRef={bindRef(2)}
          onEnter={tryApply}
        />
        <DigitBox
          value={digits[3] ?? ""}
          onChange={(v) => setDigit(3, v)}
          onBackspaceFromEmpty={() => focusAt(2)}
          disabled={disabled}
          className={c.dateSlot}
          ariaLabel="Month ones"
          inputRef={bindRef(3)}
          onEnter={tryApply}
        />
        <span className={cn("mx-0.5 text-slate-400", c.separator)}>/</span>
        <span className="mr-1 text-[0.55rem] font-medium uppercase tracking-wide text-slate-500">
          YYYY
        </span>
        <DigitBox
          value={digits[4] ?? ""}
          onChange={(v) => setDigit(4, v)}
          onBackspaceFromEmpty={() => focusAt(3)}
          disabled={disabled}
          className={c.dateSlot}
          ariaLabel="Year digit 1"
          inputRef={bindRef(4)}
          onEnter={tryApply}
        />
        <DigitBox
          value={digits[5] ?? ""}
          onChange={(v) => setDigit(5, v)}
          onBackspaceFromEmpty={() => focusAt(4)}
          disabled={disabled}
          className={c.dateSlot}
          ariaLabel="Year digit 2"
          inputRef={bindRef(5)}
          onEnter={tryApply}
        />
        <DigitBox
          value={digits[6] ?? ""}
          onChange={(v) => setDigit(6, v)}
          onBackspaceFromEmpty={() => focusAt(5)}
          disabled={disabled}
          className={c.dateSlot}
          ariaLabel="Year digit 3"
          inputRef={bindRef(6)}
          onEnter={tryApply}
        />
        <DigitBox
          value={digits[7] ?? ""}
          onChange={(v) => setDigit(7, v)}
          onBackspaceFromEmpty={() => focusAt(6)}
          disabled={disabled}
          className={c.dateSlot}
          ariaLabel="Year digit 4"
          inputRef={bindRef(7)}
          onEnter={tryApply}
        />

        {showTime ? (
          <>
            <span className={cn("mx-1.5 text-slate-300", c.separator)}>·</span>
            <span className="mr-1 text-[0.55rem] font-medium uppercase tracking-wide text-slate-500">
              HH
            </span>
            <DigitBox
              value={digits[8] ?? ""}
              onChange={(v) => setDigit(8, v)}
              onBackspaceFromEmpty={() => focusAt(7)}
              disabled={disabled}
              className={c.timeSlot}
              ariaLabel="Hour tens"
              inputRef={bindRef(8)}
              onEnter={tryApply}
            />
            <DigitBox
              value={digits[9] ?? ""}
              onChange={(v) => setDigit(9, v)}
              onBackspaceFromEmpty={() => focusAt(8)}
              disabled={disabled}
              className={c.timeSlot}
              ariaLabel="Hour ones"
              inputRef={bindRef(9)}
              onEnter={tryApply}
            />
            <span className={cn("mx-0.5 text-slate-400", c.separator)}>:</span>
            <span className="mr-1 text-[0.55rem] font-medium uppercase tracking-wide text-slate-500">
              MM
            </span>
            <DigitBox
              value={digits[10] ?? ""}
              onChange={(v) => setDigit(10, v)}
              onBackspaceFromEmpty={() => focusAt(9)}
              disabled={disabled}
              className={c.timeSlot}
              ariaLabel="Minute tens"
              inputRef={bindRef(10)}
              onEnter={tryApply}
            />
            <DigitBox
              value={digits[11] ?? ""}
              onChange={(v) => setDigit(11, v)}
              onBackspaceFromEmpty={() => focusAt(10)}
              disabled={disabled}
              className={c.timeSlot}
              ariaLabel="Minute ones"
              inputRef={bindRef(11)}
              onEnter={tryApply}
            />
            {timeFormat === "12h" ? (
              <div className="ml-1.5 flex gap-0.5">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => setIsPm(false)}
                  className={cn(
                    "h-8 min-w-[2.25rem] rounded-md border px-1.5 text-xs font-semibold transition-colors",
                    !isPm
                      ? cn(
                          "border-[#2C5282] bg-[#2C5282] text-white",
                          c.amPmButtonActive,
                        )
                      : "border-sky-200/90 bg-white text-slate-600 hover:bg-sky-50/60",
                    disabled && "cursor-not-allowed opacity-45",
                    c.amPmButton,
                  )}
                >
                  AM
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => setIsPm(true)}
                  className={cn(
                    "h-8 min-w-[2.25rem] rounded-md border px-1.5 text-xs font-semibold transition-colors",
                    isPm
                      ? cn(
                          "border-[#2C5282] bg-[#2C5282] text-white",
                          c.amPmButtonActive,
                        )
                      : "border-sky-200/90 bg-white text-slate-600 hover:bg-sky-50/60",
                    disabled && "cursor-not-allowed opacity-45",
                    c.amPmButton,
                  )}
                >
                  PM
                </button>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
      {showEnterHint ? (
        <p className={cn("text-[0.6rem] text-slate-500", c.hint)}>
          Press{" "}
          <kbd className="rounded border border-sky-200 bg-white px-0.5 font-mono text-[0.55rem]">
            Enter
          </kbd>{" "}
          in any box to apply.
        </p>
      ) : null}
      {error ? (
        <p className={cn("text-[0.65rem] font-medium text-red-600", c.error)} role="alert">
          That date or time is not valid. Check day, month, and year.
        </p>
      ) : null}
    </div>
  );
}

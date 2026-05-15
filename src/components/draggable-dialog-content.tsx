"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";
import { DialogOverlay, DialogPortal } from "../ui/dialog";
import { cn } from "../lib/utils";

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export interface DraggableDialogContentProps
  extends Omit<
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>,
    "style"
  > {
  /** When true, recenters and resets default size on open */
  open: boolean;
  showCloseButton?: boolean;
  defaultWidth: number;
  defaultHeight: number;
  minWidth?: number;
  minHeight?: number;
}

export function DraggableDialogContent({
  open,
  children,
  className,
  showCloseButton = true,
  defaultWidth,
  defaultHeight,
  minWidth = 400,
  minHeight = 280,
  onPointerDownCapture: onPointerDownCaptureProp,
  ...props
}: DraggableDialogContentProps) {
  const [position, setPosition] = React.useState<{ top: number; left: number }>({
    top: 48,
    left: 48,
  });
  const [size, setSize] = React.useState({ w: defaultWidth, h: defaultHeight });
  const posRef = React.useRef(position);
  const sizeRef = React.useRef(size);
  const dragRef = React.useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origLeft: number;
    origTop: number;
  } | null>(null);
  const resizeRef = React.useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);

  React.useLayoutEffect(() => {
    posRef.current = position;
  }, [position]);
  React.useLayoutEffect(() => {
    sizeRef.current = size;
  }, [size]);

  React.useLayoutEffect(() => {
    if (!open || typeof window === "undefined") return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = clamp(defaultWidth, minWidth, vw - 32);
    const h = clamp(defaultHeight, minHeight, vh - 32);
    setSize({ w, h });
    setPosition({
      left: clamp(Math.round((vw - w) / 2), 16, vw - w - 16),
      top: clamp(Math.round((vh - h) / 2), 16, vh - h - 16),
    });
  }, [open, defaultWidth, defaultHeight, minWidth, minHeight]);

  React.useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (typeof window === "undefined") return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      if (dragRef.current && e.pointerId === dragRef.current.pointerId) {
        const d = dragRef.current;
        const s = sizeRef.current;
        const nextLeft = d.origLeft + (e.clientX - d.startX);
        const nextTop = d.origTop + (e.clientY - d.startY);
        setPosition({
          left: clamp(nextLeft, 16, vw - s.w - 16),
          top: clamp(nextTop, 16, vh - s.h - 16),
        });
      }

      if (resizeRef.current && e.pointerId === resizeRef.current.pointerId) {
        const r = resizeRef.current;
        const pos = posRef.current;
        const nextW = r.origW + (e.clientX - r.startX);
        const nextH = r.origH + (e.clientY - r.startY);
        setSize({
          w: clamp(nextW, minWidth, vw - pos.left - 16),
          h: clamp(nextH, minHeight, vh - pos.top - 16),
        });
      }
    };

    const endDrag = (e: PointerEvent) => {
      if (dragRef.current?.pointerId === e.pointerId) dragRef.current = null;
      if (resizeRef.current?.pointerId === e.pointerId) resizeRef.current = null;
      document.body.style.removeProperty("user-select");
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
    };
  }, [minWidth, minHeight]);

  const startDrag = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const el = e.target as HTMLElement | null;
    if (!el?.closest("[data-drag-handle]")) return;
    if (el.closest("button,a,input,textarea,select,[role='tab']")) return;
    e.preventDefault();
    document.body.style.userSelect = "none";
    const pos = posRef.current;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origLeft: pos.left,
      origTop: pos.top,
    };
  };

  const startResize = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    document.body.style.userSelect = "none";
    const s = sizeRef.current;
    resizeRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origW: s.w,
      origH: s.h,
    };
  };

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        {...props}
        className={cn(
          "fixed z-50 flex flex-col overflow-hidden rounded-xl border border-sky-200/80 bg-transparent p-0 shadow-2xl outline-none",
          "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
          className,
        )}
        style={{
          top: position.top,
          left: position.left,
          width: size.w,
          height: size.h,
          transform: "none",
          maxWidth: "calc(100vw - 32px)",
          maxHeight: "calc(100vh - 32px)",
        }}
        onPointerDownCapture={(e) => {
          startDrag(e);
          onPointerDownCaptureProp?.(e);
        }}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            type="button"
            data-dialog-interactive=""
            className="absolute top-3 right-3 z-[1] rounded-md p-1.5 text-slate-600 opacity-80 ring-offset-background transition-opacity hover:bg-sky-100 hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden"
            aria-label="Close"
          >
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
        <button
          type="button"
          title="Resize"
          aria-label="Resize dialog"
          data-resize-handle=""
          className="absolute bottom-1.5 right-1.5 z-[1] flex h-6 w-6 cursor-se-resize touch-none items-end justify-end rounded border border-transparent bg-white/80 p-0.5 text-slate-500 shadow-sm hover:border-sky-300 hover:text-[#2C5282] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
          onPointerDown={startResize}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            aria-hidden
            className="pointer-events-none opacity-70"
          >
            <path
              d="M11 11h2v2h-2v-2zm0-4h2v2h-2V7zm-4 4h2v2H7v-2zm4-8h2v2h-2V3zM7 7h2v2H7V7zM3 11h2v2H3v-2zm0-4h2v2H3V7zm4-4h2v2H7V3zM3 3h2v2H3V3z"
              fill="currentColor"
            />
          </svg>
        </button>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

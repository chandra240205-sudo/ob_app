"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectGroup {
  label: string;
  options: SelectOption[];
}

interface CustomSelectProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options?: SelectOption[];
  groups?: SelectGroup[];
  placeholder?: string;
  required?: boolean;
  triggerClassName?: string;
}

export function CustomSelect({
  id,
  name,
  value,
  onChange,
  options = [],
  groups = [],
  placeholder = "Pilih...",
  required = false,
  triggerClassName = "",
}: CustomSelectProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 200,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const flatOptions = useMemo(() => {
    if (groups.length > 0) {
      return [...options, ...groups.flatMap((g) => g.options)];
    }
    return options;
  }, [options, groups]);

  const selectedLabel = useMemo(() => {
    const found = flatOptions.find((o) => o.value === value);
    return found ? found.label : placeholder;
  }, [flatOptions, value, placeholder]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuWidth = Math.min(Math.max(Math.round(rect.width), 170), 360);
    const estHeight = 260;

    let top = Math.round(rect.bottom + 6);
    let left = Math.round(rect.left);

    if (rect.bottom + 6 + estHeight > window.innerHeight - 12 && rect.top - estHeight - 6 > 12) {
      top = Math.round(rect.top - estHeight - 6);
    }
    if (left + menuWidth > window.innerWidth - 12) {
      left = Math.max(12, Math.round(rect.right - menuWidth));
    }

    setCoords({ top, left, width: menuWidth });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const handleScroll = () => updatePosition();
    const handleResize = () => setOpen(false);

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", handleResize);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleResize);
    };
  }, [open]);

  const renderOptionRow = (opt: SelectOption) => {
    const isSelected = opt.value === value;
    return (
      <button
        key={`${opt.value}-${opt.label}`}
        type="button"
        onClick={() => {
          onChange(opt.value);
          setOpen(false);
        }}
        className={`ws-btn w-full text-left cursor-pointer select-none flex items-center justify-between gap-3 px-3.5 py-2 text-xs transition ${
          isSelected
            ? "font-bold text-[#0B6B88] bg-cyan-50/80 hover:bg-cyan-50"
            : "font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900"
        }`}
      >
        <span className="truncate">{opt.label}</span>
        <span className={`text-[#0B6B88] font-extrabold shrink-0 ${isSelected ? "" : "invisible"}`}>
          ✓
        </span>
      </button>
    );
  };

  return (
    <div className="inline-block w-full align-middle">
      {name && (
        <input
          type="hidden"
          name={name}
          value={value}
          required={required}
          readOnly
        />
      )}

      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`ws-btn cursor-pointer select-none flex items-center justify-between gap-2.5 w-full bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${triggerClassName}`}
      >
        <span className="truncate">{selectedLabel}</span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: coords.width,
              maxHeight: 260,
              overflowY: "auto",
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 14,
              boxShadow: "0 12px 28px -4px rgba(15, 23, 42, 0.16)",
              padding: "6px 0",
              zIndex: 99999,
            }}
          >
            {options.map(renderOptionRow)}
            {groups.map((grp) => (
              <div key={grp.label}>
                <div className="px-3.5 pt-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  {grp.label}
                </div>
                {grp.options.map(renderOptionRow)}
              </div>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}

"use client";

import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";

const OPTIONS = ["Website", "Booking / Automation", "AI solution", "Not sure yet"];

type Props = { value: string; onChange: (v: string) => void; className: string };

export default function ServiceSelect({ value, onChange, className }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  function show() {
    setActive(Math.max(0, OPTIONS.indexOf(value)));
    setOpen(true);
  }

  function choose(v: string) {
    onChange(v);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Tab" || e.key === "Escape") return setOpen(false);
    if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) return;
    e.preventDefault();
    if (!open) return show();
    if (e.key === "ArrowDown") setActive((active + 1) % OPTIONS.length);
    else if (e.key === "ArrowUp") setActive((active - 1 + OPTIONS.length) % OPTIONS.length);
    else choose(OPTIONS[active]);
  }

  return (
    <div className="relative z-20">
      <button
        type="button"
        role="combobox"
        aria-label="Select a service"
        aria-expanded={open}
        aria-controls="service-list"
        aria-activedescendant={open ? `service-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        className={`${className} flex items-center justify-between text-left`}
      >
        <span className={value ? "" : "text-white/60"}>{value || "Select a Service"}</span>
        <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          id="service-list"
          role="listbox"
          className="absolute inset-x-0 top-full mt-2 rounded-xl border border-white/15 bg-[#151515] p-1.5 shadow-2xl"
        >
          {OPTIONS.map((o, i) => (
            <li
              key={o}
              id={`service-${i}`}
              role="option"
              aria-selected={value === o}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(o)}
              className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm ${
                active === i ? "bg-[#f5b800] font-semibold text-black" : "text-white"
              }`}
            >
              {o}
              {value === o && <Check size={15} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

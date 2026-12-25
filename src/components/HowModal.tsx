"use client";

import { useRef, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import HowSection from "./HowSection";

const STEPS = [
  ["Tell us", "You tell us what’s slowing your business down."],
  ["Understand", "We learn how your business actually works."],
  ["Plan", "We design a solution around your real needs."],
  ["Build", "We turn the plan into a working digital system."],
  ["Manage", "We keep everything running, secure and up to date."],
  ["Grow", "We help your digital system grow with your business."],
];

export default function HowModal() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  return (
    // id="how" keeps the "How It Works" menu link working
    <div id="how" className="mt-16 flex scroll-mt-32 flex-col items-center">
      <h3 className="text-3xl font-semibold tracking-[-0.03em] md:text-4xl">How it works</h3>
      <ol className="mb-8 mt-6 grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="rounded-2xl border border-line bg-white p-5">
            <span className="text-sm font-bold text-[#b06e00]">0{i + 1}</span>
            <h4 className="mt-1 text-lg font-bold">{title}</h4>
            <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
        className="inline-flex items-center bg-[#f5b800] text-neutral-900 min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold justify-center"
      >
        Find your solution – try it <ChevronRight size={16} />
      </button>

      <dialog
        ref={dialog}
        aria-label="From problem to progress"
        data-lenis-prevent
        onClose={() => setOpen(false)}
        className="m-auto max-h-[94svh] w-[min(96vw,820px)] overflow-y-auto overscroll-contain rounded-3xl bg-bg p-0 text-ink backdrop:bg-black/70"
      >
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          aria-label="Close"
          className="absolute right-3 top-3 z-20 rounded-full bg-white p-2 shadow"
        >
          <X size={20} />
        </button>
        {open && <HowSection compact />}
      </dialog>
    </div>
  );
}
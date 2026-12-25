"use client";

import Image from "next/image";
import { useRef } from "react";
import { Play, X } from "lucide-react";

export default function CaseSection() {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  const openDemo = () => {
    dialog.current?.showModal();
    video.current?.play().catch(() => {});
  };

  return (
    <section id="case" className="bg-[#0d1015] text-white">
      <div className="grid lg:grid-cols-[1.6fr_1fr]">
        {/* Workflow photo */}
        <div className="relative flex items-center">
          <Image
            src="/images/case/workflow-banner.jpg"
            alt="Workflow from new enquiry to invoice, beside a phone showing a confirmed booking"
            width={2000}
            height={1116}
            sizes="(min-width: 1024px) 64vw, 100vw"
            className="h-auto w-full"
          />
          {/* Fades the photo into the dark panel */}
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0d1015] via-transparent via-20% to-transparent lg:bg-gradient-to-l lg:via-transparent" />
        </div>

        {/* Text */}
        <div className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:pr-[5vw]">
          <h2 className="mt-3 text-[clamp(28px,3vw,52px)] font-bold leading-[1.12] tracking-[-0.02em] text-white">
            Imagine you run a cleaning business.
          </h2>
          <p className="mt-4 max-w-md text-base leading-7 text-white/80">
            That&rsquo;s not just a website. That&rsquo;s a digital business system.
          </p>
          <button type="button" onClick={openDemo} className="mt-7 inline-flex w-fit items-center border-2 border-[#f5b800] text-[#f5b800] transition-colors hover:bg-[#f5b800] hover:text-[#0d1015] min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold justify-center">
            Watch Demo
            <Play size={15} fill="currentColor" />
          </button>
        </div>
      </div>

      <dialog
        ref={dialog}
        aria-label="Demo video"
        onClose={() => video.current?.pause()}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-[min(92vw,960px)] rounded-2xl bg-black p-0 backdrop:bg-black/80"
      >
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Close video" className="ml-auto block p-3 text-white">
          <X size={22} />
        </button>
        <video ref={video} src="/videos/demo.mp4" controls playsInline preload="none" className="aspect-video w-full" />
      </dialog>
    </section>
  );
}
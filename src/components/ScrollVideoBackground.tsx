"use client";

import { useEffect, useState } from "react";

// One still image per section, in place of the old 80-frame scroll animation.
const BACKGROUNDS = [
  { id: "question", src: "/images/bg/question.webp" },
  { id: "final-cta", src: "/images/bg/final-cta.webp" },
];

export default function ScrollVideoBackground() {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const visible = new Set<string>();
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target.id);
        else visible.delete(e.target.id);
      }
      setActive(BACKGROUNDS.find((b) => visible.has(b.id))?.id ?? null);
    });
    for (const { id } of BACKGROUNDS) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed left-0 top-0 z-0 h-lvh w-full">
      {BACKGROUNDS.map(({ id, src }) => (
        <div
          key={id}
          className={`absolute inset-0 bg-cover bg-center transition-opacity duration-500 ${active === id ? "opacity-100" : "opacity-0"}`}
          style={{ backgroundImage: `url(${src})` }}
        />
      ))}
    </div>
  );
}

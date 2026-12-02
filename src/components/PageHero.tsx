import type { ReactNode } from "react";

export default function PageHero({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="bg-bg px-[6vw] pb-16 pt-[150px] md:pb-24 md:pt-[190px]">
      <div className="mx-auto max-w-[1200px]">
        <p className="mb-5 text-xs font-bold uppercase tracking-[0.18em] text-accent-deep">{eyebrow}</p>
        <h1 className="max-w-[900px] text-[clamp(38px,6vw,84px)] font-normal leading-[1] tracking-[-0.05em] text-ink">
          {title}
        </h1>
        {children && (
          <p className="mt-7 max-w-[640px] text-base leading-[1.7] text-muted md:text-lg">{children}</p>
        )}
      </div>
    </section>
  );
}

"use client";

import {
  motion,
  useInView,
  useScroll,
  useMotionValueEvent,
  AnimatePresence,
} from "framer-motion";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  Globe2,
  Workflow,
  Bot,
  Link2,
  BarChart3,
  Rocket,
  ChevronRight,
  MessageCircle,
  Package,
  ArrowUpRight,
} from "lucide-react";
import Loop from "./Loop";
import { drawFrame } from "@/lib/drawFrame";

/* ------------------------------------------------------------------ */
/* CONFIG                                                              */
/* ------------------------------------------------------------------ */

const TOTAL_FRAMES = 200;

// 0.08 = godak mrudu (tikak passen), 0.25 = ikman
const SMOOTHNESS = 0.14;

// Real frame index (0-based) where each scene starts.
const CARD_START_FRAMES = [0, 34, 68, 100, 134, 168];

// Dissolve / transition frames to skip (inclusive index ranges).
const SKIP_RANGES: [number, number][] = [
  [28, 33],
  [62, 67],
  [94, 99],
  [128, 133],
  [162, 167],
];

// Frames that are actually shown while scrolling
const FRAME_MAP = Array.from({ length: TOTAL_FRAMES }, (_, i) => i).filter(
  (i) => !SKIP_RANGES.some(([a, b]) => i >= a && i <= b)
);

const FIRST_BATCH = 8; 
const CONCURRENCY = 4; 

const END_THRESHOLD = 0.94;
const DEBUG = false;
const SHOW_OVERLAY = false;

const framePath = (i: number, mobile: boolean) =>
  `/journey-frames/${mobile ? "mobile/" : ""}frame_${String(i + 1).padStart(3, "0")}.webp`;

const journey = [
  { n: "01", title: "Build", text: "We create the website, app or platform your business needs.", Icon: Globe2 },
  { n: "02", title: "Automate", text: "Repetitive tasks become automated workflows.", Icon: Workflow },
  { n: "03", title: "AI", text: "AI helps your team respond, understand and work faster.", Icon: Bot },
  { n: "04", title: "Integrate", text: "Your tools work together instead of working separately.", Icon: Link2 },
  { n: "05", title: "Understand", text: "Turn your business data into simple, useful dashboards.", Icon: BarChart3 },
  { n: "06", title: "Grow", text: "Improve your digital presence and turn more visitors into customers.", Icon: Rocket },
];

/* ------------------------------------------------------------------ */
/* SMALL HELPERS                                                       */
/* ------------------------------------------------------------------ */

function Reveal({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, {
    amount: 0.15,
    margin: "0px 0px -80px 0px",
    once: true,
  });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function AnimatedWords({
  text,
  delay = 0,
  className = "",
}: {
  text: string;
  delay?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex flex-wrap gap-x-[0.22em] ${className}`}>
      {text.split(" ").map((word, index) => (
        <motion.span
          key={`${word}-${index}`}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{
            duration: 0.55,
            delay: delay + index * 0.055,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="inline-block"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* SCROLL FRAME STAGE                                                  */
/* ------------------------------------------------------------------ */

function FrameStage() {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const imagesRef = useRef<Map<number, HTMLImageElement>>(new Map());
  const genRef = useRef(0); 

  const posRef = useRef(0);  
  const lastDrawnRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const targetRef = useRef(0); // scroll eken ona position (FRAME_MAP eke)
  const currentRef = useRef(0); // dan penwana position
  const lastTimeRef = useRef(0);

  const [loadPercent, setLoadPercent] = useState(0);
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const [active, setActive] = useState(0);
  const [frameIdx, setFrameIdx] = useState(0);
  const [done, setDone] = useState(false);
  /* ---------- draw (object-fit: cover) ---------- */
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ok = (im?: HTMLImageElement) =>
      !!im && im.complete && im.naturalWidth > 0;

    const pos = currentRef.current;
    const base = Math.floor(pos);
    let idx = FRAME_MAP[base];
    let img = imagesRef.current.get(idx);
    const exact = ok(img);

    // load wela nathnam lagama frame eka
    for (let k = 1; !ok(img) && k < TOTAL_FRAMES; k++) {
      const prev = imagesRef.current.get(FRAME_MAP[base] - k);
      idx = ok(prev) ? FRAME_MAP[base] - k : FRAME_MAP[base] + k;
      img = imagesRef.current.get(idx);
    }
    if (!img || !ok(img)) return;

    const next = imagesRef.current.get(FRAME_MAP[base + 1]);
    // no cross-fade on phones: two frames on top of each other look blurry
    const phone = canvas.clientWidth < 768 && canvas.clientHeight > canvas.clientWidth;
    const mix = !phone && exact && ok(next) ? pos - base : 0;

    const key = idx + mix;
    if (lastDrawnRef.current === key) return;
    lastDrawnRef.current = key;

    drawFrame(canvas, img);
    if (mix > 0 && next) drawFrame(canvas, next, { alpha: mix });
  }, []);

  const scheduleDraw = useCallback(() => {
    if (rafRef.current !== null) return;

    const tick = (now: number) => {
      const dt = lastTimeRef.current
        ? Math.min(now - lastTimeRef.current, 50)
        : 1000 / 60;
      lastTimeRef.current = now;

      const diff = targetRef.current - currentRef.current;
      const settled = Math.abs(diff) < 0.05;
      // nawathunama sampurna frame ekakata snap wenawa
      currentRef.current = settled
        ? Math.round(targetRef.current)
        : currentRef.current + diff * (1 - Math.pow(1 - SMOOTHNESS, dt / (1000 / 60)));

      draw();

      if (settled) {
        rafRef.current = null;
        lastTimeRef.current = 0;
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [draw]);

  /* ---------- canvas resize (DPR cap: 2 on phones, 1.5 elsewhere) ---------- */
  useEffect(() => {
    const resize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      // phones have dense screens; 1.5 left the frames looking soft
      const dpr = Math.min(window.devicePixelRatio || 1, canvas.clientWidth < 768 ? 2 : 1.5);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      // mobile URL-bar show/hide fires resize; skip if nothing changed
      // (assigning width/height clears the canvas and causes flicker)
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w;
      canvas.height = h;
      lastDrawnRef.current = null;
      draw();
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [draw]);

  /* ---------- pick mobile / desktop frames ---------- */
  // null until checked in the browser, so the wrong set is never downloaded first
  const [isMobile, setIsMobile] = useState<boolean | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px) and (orientation: portrait)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  /* ---------- load: frame  ---------- */
  useEffect(() => {
    if (isMobile === null) return;
    const gen = ++genRef.current;
    const images = imagesRef.current;
    readyRef.current = false;
    setReady(false);
    setLoadPercent(0);

    let next = 0;

    const loadOne = () => {
      if (gen !== genRef.current || next >= TOTAL_FRAMES) return;
      const i = next++;
      const img = new Image();
      img.decoding = "async";

      img.onload = () => {
        if (gen !== genRef.current) return;
        images.set(i, img);

        if (!readyRef.current) {
          let have = 0;
          for (let k = 0; k < FIRST_BATCH; k++) {
            if (images.has(k)) have++;
          }
          setLoadPercent(Math.round((have / FIRST_BATCH) * 100));
          if (have >= FIRST_BATCH) {
            readyRef.current = true;
            setReady(true);
          }
        }

        if (lastDrawnRef.current === null || i === posRef.current) {
          lastDrawnRef.current = null;
          scheduleDraw();
        }
        loadOne();  
      };

      img.onerror = () => {
        if (gen !== genRef.current) return;
        if (!readyRef.current && i < FIRST_BATCH) {
          readyRef.current = true;
          setReady(true);
        }
        loadOne();
      };

      img.src = framePath(i, isMobile);
    };

    for (let c = 0; c < CONCURRENCY; c++) loadOne();

    return () => {
      genRef.current++;  
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastTimeRef.current = 0;
      images.clear();
      lastDrawnRef.current = null;
    };
  }, [isMobile, scheduleDraw]);

  /* ---------- scroll -> frame  ---------- */
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  const apply = useCallback(
    (p: number) => {
      const clamped = Math.min(Math.max(p, 0), 1);
      const mapPos = clamped * (FRAME_MAP.length - 1);
      const actual = FRAME_MAP[Math.round(mapPos)];
      posRef.current = actual;
      targetRef.current = mapPos;
      scheduleDraw();

      if (DEBUG) setFrameIdx((prev) => (prev === actual ? prev : actual));

      let a = 0;
      for (let i = 0; i < CARD_START_FRAMES.length; i++) {
        if (actual >= CARD_START_FRAMES[i]) a = i;
      }
      setActive((prev) => (prev === a ? prev : a));

      const finished = clamped >= END_THRESHOLD;
      setDone((prev) => (prev === finished ? prev : finished));
    },
    [scheduleDraw]
  );

  useMotionValueEvent(scrollYProgress, "change", apply);

  useEffect(() => {
    // page eka meda indan load unoth kelinma e frame ekata
    currentRef.current =
      Math.min(Math.max(scrollYProgress.get(), 0), 1) * (FRAME_MAP.length - 1);
    apply(scrollYProgress.get());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = journey[active];
  const Icon = current.Icon;

  return (
    <div
      id="solutions"
      ref={trackRef}
      className="relative mt-16 h-[220vh] md:h-[300vh]"
    >
      {/* STICKY STAGE (full screen) */}
      <div className="sticky top-0 h-[100svh] w-full">
        <div className="relative h-full w-full overflow-hidden bg-bg">
          {/* CANVAS */}
          <canvas
            ref={canvasRef}
            aria-hidden
            className="absolute inset-0 h-full w-full"
          />

          {/* DEBUG */}
          {DEBUG && (
            <div className="absolute left-1/2 top-4 z-40 -translate-x-1/2 rounded bg-black px-3 py-1 text-xs text-white">
              frame index: {frameIdx} (file: frame_
              {String(frameIdx + 1).padStart(3, "0")}) · loaded:{" "}
              {imagesRef.current.size}
            </div>
          )}

          {/* LOADER */}
          <AnimatePresence>
            {!ready && (
              <motion.div
                key="loader"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0 z-30 grid place-items-center bg-bg"
              >
                <div className="w-[180px]">
                  <div className="h-[2px] w-full overflow-hidden rounded bg-black/10">
                    <div
                      className="h-full bg-accent transition-[width] duration-200"
                      style={{ width: `${loadPercent}%` }}
                    />
                  </div>
                  <p className="mt-3 text-center text-[10px] uppercase tracking-[0.13em] text-neutral-500">
                    Loading {loadPercent}%
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* OVERLAY (SHOW_OVERLAY = true  ) */}
          {SHOW_OVERLAY && (
            <>
              <div className="absolute left-[5vw] right-[5vw] top-6 z-10 flex items-start justify-between md:left-[6vw] md:right-[6vw] md:top-8 short:top-3">
                <span className="text-[10px] tracking-[0.12em] text-neutral-600">
                  {current.n} / 06
                </span>
                <span className="text-[9px] uppercase tracking-[0.12em] text-neutral-500">
                  {active === 0
                    ? "Start"
                    : active === journey.length - 1
                    ? "Result"
                    : "Next"}
                </span>
              </div>

              <div className="absolute bottom-8 left-[5vw] right-[5vw] z-10 flex items-end justify-between gap-6 md:bottom-10 md:left-[6vw] md:right-[6vw] short:bottom-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.title}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -16 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <h3 className="text-[40px] leading-none tracking-[-0.04em] text-neutral-900 sm:text-[56px] md:text-[72px] short:text-[34px]">
                      {current.title}
                    </h3>
                    <p className="mt-3 max-w-[340px] text-[13px] leading-[1.6] text-neutral-700 md:text-[15px] short:mt-2 short:text-[12px] short:leading-[1.45]">
                      {current.text}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`icon-${current.title}`}
                    initial={{ opacity: 0, scale: 0.7, rotate: -10 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.4 }}
                    className="grid h-[68px] w-[68px] shrink-0 place-items-center rounded-[18px] border border-black/10 bg-white/50 text-neutral-900 md:h-[84px] md:w-[84px]"
                  >
                    <Icon size={32} strokeWidth={1.5} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </>
          )}

          {/* END BUTTON: LEFT (Payment options) */}
          <motion.a
            href="#payment"
            initial={false}
            animate={done ? { opacity: 1, x: 0 } : { opacity: 0, x: -50 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            whileHover={done ? { y: -3 } : undefined}
            whileTap={done ? { scale: 0.97 } : undefined}
            style={{ pointerEvents: done ? "auto" : "none" }}
            tabIndex={done ? 0 : -1}
            aria-hidden={!done}
            className="absolute bottom-8 left-[5vw] z-20 inline-flex items-center bg-accent text-black shadow-[0_12px_30px_rgba(243,181,27,0.3)] md:bottom-10 md:left-[6vw] short:bottom-4 short:py-2.5 md:short:py-2.5 min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold justify-center"
          >
            {done && (
              <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent"
                initial={{ scale: 1, opacity: 0 }}
                animate={{ scale: [1, 1.35], opacity: [0.8, 0] }}
                transition={{
                  duration: 1.8,
                  delay: 0.9,
                  repeat: Infinity,
                  ease: "easeOut",
                }}
              />
            )}
            <Package size={15} />
            Payment options
            <motion.span
              className="inline-flex"
              animate={done ? { x: [0, 5, 0] } : { x: 0 }}
              transition={{
                duration: 1.2,
                delay: 0.9,
                repeat: Infinity,
                repeatDelay: 0.6,
                ease: "easeInOut",
              }}
            >
              <ChevronRight size={14} />
            </motion.span>
          </motion.a>

          {/* END BUTTON: RIGHT (Let's Talk) */}
          <motion.a
            href="/book"
            initial={false}
            animate={done ? { opacity: 1, x: 0 } : { opacity: 0, x: 50 }}
            transition={{
              duration: 0.6,
              delay: done ? 0.08 : 0,
              ease: [0.22, 1, 0.36, 1],
            }}
            whileHover={done ? { y: -3 } : undefined}
            whileTap={done ? { scale: 0.97 } : undefined}
            style={{ pointerEvents: done ? "auto" : "none" }}
            tabIndex={done ? 0 : -1}
            aria-hidden={!done}
            className="absolute bottom-8 right-[5vw] z-20 inline-flex items-center bg-black text-white shadow-[0_12px_30px_rgba(0,0,0,0.25)] md:bottom-10 md:right-[6vw] short:bottom-4 short:py-2.5 md:short:py-2.5 min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold justify-center"
          >
            {done && (
              <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-full border-2 border-black/60"
                initial={{ scale: 1, opacity: 0 }}
                animate={{ scale: [1, 1.35], opacity: [0.7, 0] }}
                transition={{
                  duration: 1.8,
                  delay: 1.1,
                  repeat: Infinity,
                  ease: "easeOut",
                }}
              />
            )}
            <motion.span
              className="inline-flex"
              animate={done ? { rotate: [0, -14, 14, -10, 10, 0] } : { rotate: 0 }}
              transition={{
                duration: 0.8,
                delay: 1.1,
                repeat: Infinity,
                repeatDelay: 1.6,
                ease: "easeInOut",
              }}
            >
              <MessageCircle size={15} />
            </motion.span>
            Book a Free Call
          </motion.a>

          {/* PROGRESS DOTS */}
          {/* <div className="absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-3 md:right-[2.5vw]">
            {journey.map((j, i) => (
              <div key={j.n} className="flex items-center justify-end gap-2">
                <span
                  className={`hidden text-[9px] uppercase tracking-[0.12em] transition-opacity duration-300 md:block ${
                    i === active ? "text-neutral-900 opacity-100" : "opacity-0"
                  }`}
                >
                  {j.title}
                </span>
                <span
                  className="block rounded-full transition-all duration-300"
                  style={{
                    width: i === active ? 10 : 6,
                    height: i === active ? 10 : 6,
                    background: i === active ? "#F3B51B" : "rgba(0,0,0,0.25)",
                  }}
                />
              </div>
            ))}
          </div> */}

          {/* PROGRESS BAR (bottom) */}
          <motion.div
            className="absolute bottom-0 left-0 z-20 h-[2px] w-full origin-left bg-accent"
            style={{ scaleX: scrollYProgress }}
          />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* SECTION                                                             */
/* ------------------------------------------------------------------ */

export default function JourneySection() {
  const ease = [0.22, 1, 0.36, 1] as const;
  return (
    // overflow-x-clip (NOT overflow-hidden): overflow-hidden breaks position: sticky
    <section className="relative overflow-x-clip bg-bg pb-[100px] pt-[100px] md:pb-[145px] md:pt-[145px]">
      <Loop
        className="pointer-events-none absolute right-[-250px] top-[10%] h-[600px] w-[600px] rounded-full bg-[radial-gradient(circle,rgba(243,181,27,0.08),transparent_68%)]"
        animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.8, 0.5] }}
        rest={{ scale: 1, opacity: 0.5 }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative z-10">
        {/* HEADER (padded) */}
       {/* HEADER (padded, centered) */}
<div className="px-[5vw] text-center md:px-[6vw]">
  <h2 className="mx-auto max-w-[900px] text-[clamp(40px,5vw,72px)] font-normal leading-[0.98] tracking-[-0.04em]">
    <AnimatedWords
      text="We build your digital system."
      delay={0.05}
      className="justify-center"
    />
    <br />
    <span className="text-[#d88900]">
      <AnimatedWords
        text="Step by step."
        delay={0.3}
        className="justify-center"
      />
    </span>
  </h2>

  <Reveal delay={0.15}>
    <p className="mx-auto mt-7 max-w-[540px] text-[15px] leading-[1.7] text-gray-500 sm:text-[18px]">
      You don&apos;t need to change everything at once. We build the
      right pieces, connect them together, and improve them as your
      business grows.
    </p>
  </Reveal>
</div>
        {/* SCROLL-SCRUBBED FRAME STAGE */}
        <FrameStage />

        {/* BOTTOM STATEMENT (padded) */}
       
        <div className="mx-auto max-w-[calc(1200px+12vw)] px-[5vw] md:px-[6vw]">

          <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.8, ease }}
                  className="mt-24 border-t border-black/10 pt-10
                  sm:mt-28 sm:pt-14 "
                >
                  <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
                    <div>
                     
                      <h3 className="max-w-[900px] text-[clamp(34px,5.5vw,72px)]
                      font-medium leading-[1.04] tracking-[-0.055em]">
                            One connected system.{" "}
                        <span className="text-[#d88900]">
               Built around how your business actually
                works.
                        </span>
                      </h3>
                    </div>
        
                    <a
                      href="#solutions"
                      className="group inline-flex w-fit items-center gap-3
                      border-b border-[#d88900]/50 pb-3 text-sm
                      font-medium text-black transition-colors
                      hover:border-[#d88900] hover:text-[#d88900]"
                    >
                     Find your solution
                      <ArrowUpRight
                        size={18}
                        className="transition-transform duration-300
                        group-hover:-translate-y-1 group-hover:translate-x-1"
                      />
                    </a>
                  </div>
                </motion.div>
        </div>
      </div>
    </section>
  );
}
/**
 * Shared, ref-counted body scroll lock.
 *
 * Why: SiteLoader and ContactModal both used to do
 *   const prev = body.style.overflow; body.style.overflow = "hidden"; ... restore prev
 * If they overlapped (modal opened while loader was still showing), the second
 * one saved "hidden" as its "previous" value and restored it later, leaving the
 * body locked forever (page cannot scroll on mobile).
 *
 * Now every locker just calls lockScroll() and gets back an unlock function.
 * The body is only unlocked when the LAST lock is released.
 */
let locks = 0;

export function lockScroll(): () => void {
  if (typeof document === "undefined") return () => {};

  locks++;
  if (locks === 1) {
    document.body.style.overflow = "hidden";
    window.__lenis?.stop();
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks = Math.max(0, locks - 1);
    if (locks === 0) {
      document.body.style.removeProperty("overflow");
      window.__lenis?.start();
    }
  };
}

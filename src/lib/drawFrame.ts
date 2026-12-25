/**
 * Draws a scroll-frame onto a canvas.
 *
 * Desktop / landscape: classic object-fit: cover (unchanged look).
 *
 * Portrait phones: cover crops a lot when the frame's aspect ratio differs
 * from the tall screen, so details baked into the frame get cut off. Here,
 * if cover would crop more than `maxCrop` (default 12%), the frame is drawn
 * "contain" (whole frame visible), centred in the area BELOW the fixed
 * header, and the leftover space is filled with the frame's own top/bottom
 * edge colour so there is no visible seam.
 */
const HEADER_PX = 78; // fixed site header height (HeroSection)

const edgeCache = new WeakMap<HTMLImageElement, [string, string]>();
let probe: HTMLCanvasElement | null = null;

function edgeColors(img: HTMLImageElement): [string, string] {
  const cached = edgeCache.get(img);
  if (cached) return cached;
  let result: [string, string] = ["#f7f7f4", "#f7f7f4"];
  try {
    if (!probe) {
      probe = document.createElement("canvas");
      probe.width = 1;
      probe.height = 1;
    }
    const pctx = probe.getContext("2d", { willReadFrequently: true });
    if (pctx) {
      const sample = (sy: number) => {
        pctx.clearRect(0, 0, 1, 1);
        pctx.drawImage(img, 0, sy, img.naturalWidth, 2, 0, 0, 1, 1);
        const [r, g, b] = pctx.getImageData(0, 0, 1, 1).data;
        return `rgb(${r},${g},${b})`;
      };
      result = [sample(0), sample(Math.max(0, img.naturalHeight - 2))];
    }
  } catch {
    /* keep fallback colours */
  }
  edgeCache.set(img, result);
  return result;
}

export function drawFrame(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
    opts: { maxCrop?: number; alpha?: number } = {}
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const cw = canvas.width;
  const ch = canvas.height;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const maxCrop = opts.maxCrop ?? 0.12;

  const canvasAspect = cw / ch;
  const imgAspect = iw / ih;
  const crop =
    1 - Math.min(canvasAspect, imgAspect) / Math.max(canvasAspect, imgAspect);
  const portrait = ch > cw;

  const alpha = opts.alpha ?? 1;
  if (alpha === 1) ctx.clearRect(0, 0, cw, ch);
  ctx.globalAlpha = alpha;

  if (!portrait || crop <= maxCrop) {
    // cover
    const scale = Math.max(cw / iw, ch / ih);
    const w = iw * scale;
    const h = ih * scale;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
    return;
  }

  // contain, centred below the header
  const cssToPx = canvas.clientHeight ? ch / canvas.clientHeight : 1;
  const topInset = Math.min(HEADER_PX * cssToPx, ch * 0.2);
  const areaH = ch - topInset;
  const scale = Math.min(cw / iw, areaH / ih);
  const w = iw * scale;
  const h = ih * scale;
  const x = (cw - w) / 2;
  const y = topInset + (areaH - h) / 2;

  const [top, bottom] = edgeColors(img);
  const g = ctx.createLinearGradient(0, 0, 0, ch);
  const a = Math.min(Math.max(y / ch, 0), 1);
  const b = Math.min(Math.max((y + h) / ch, 0), 1);
  g.addColorStop(0, top);
  g.addColorStop(a, top);
  g.addColorStop(b, bottom);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cw, ch);

  ctx.drawImage(img, x, y, w, h);
}

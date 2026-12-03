import type { NormalizedRect, PhotoboothFrame } from './frames';

export interface PlacedSticker {
  instanceId: string;
  stickerId: string;
  name: string;
  src: string;
  /** Normalized 0..1 center X on the full output canvas */
  x: number;
  /** Normalized 0..1 center Y on the full output canvas */
  y: number;
  /** Normalized width relative to canvas width (e.g. 0.22 = 22% of canvas width) */
  widthRatio: number;
  /** Natural aspect ratio width / height */
  aspectRatio: number;
  /** Rotation in degrees */
  rotation: number;
}

export type StripBackdropStyle = 'card' | 'border';

export interface PreparedFrameData {
  keyedCanvas: HTMLCanvasElement;
  previewDataUrl: string;
  width: number;
  height: number;
  slots: NormalizedRect[];
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();
const preparedFrameCache = new Map<string, Promise<PreparedFrameData>>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      imageCache.delete(src);
      reject(err);
    };
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

/**
 * Crops and straightens the exact photostrip out of the user's frame asset
 * without altering any decorations, text, or layout proportions.
 */
function extractCroppedStrip(
  img: HTMLImageElement,
  frame: PhotoboothFrame,
  targetWidth: number
): HTMLCanvasElement {
  const { x, y, w, h, rotateDeg = 0 } = frame.crop;
  const scale = targetWidth / w;
  const targetHeight = Math.round(h * scale);

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (Math.abs(rotateDeg) > 0.01) {
    // Rotate around the center of the crop box to straighten slight scan tilt
    ctx.save();
    ctx.translate(targetWidth / 2, targetHeight / 2);
    ctx.rotate((rotateDeg * Math.PI) / 180);
    // Slight 1.018 zoom hides any 1-pixel corner edge from sub-degree straightening
    const zoom = 1.018;
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.drawImage(
      img,
      cx - (w / 2) / zoom,
      cy - (h / 2) / zoom,
      w / zoom,
      h / zoom,
      -targetWidth / 2,
      -targetHeight / 2,
      targetWidth,
      targetHeight
    );
    ctx.restore();
  } else {
    ctx.drawImage(img, x, y, w, h, 0, 0, targetWidth, targetHeight);
  }

  return canvas;
}

/**
 * Extends a 3-slot strip to a 4-slot strip by splicing the middle band cleanly
 * between slot 2 and slot 3, keeping top/bottom artwork untouched.
 */
function buildStripForPoseCount(
  baseStrip: HTMLCanvasElement,
  frame: PhotoboothFrame,
  poseCount: 3 | 4
): { canvas: HTMLCanvasElement; slots: NormalizedRect[] } {
  if (poseCount === 3) {
    return { canvas: baseStrip, slots: [...frame.slots3] };
  }

  const w = baseStrip.width;
  const h = baseStrip.height;
  const bandY1 = Math.round(frame.middleBand.yStart * h);
  const bandY2 = Math.round(frame.middleBand.yEnd * h);
  const bandH = bandY2 - bandY1;
  const newH = h + bandH;

  const extended = document.createElement('canvas');
  extended.width = w;
  extended.height = newH;
  const ctx = extended.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { canvas: baseStrip, slots: [...frame.slots3] };

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Top + Slot 1 + Slot 2 (0 .. bandY2)
  ctx.drawImage(baseStrip, 0, 0, w, bandY2, 0, 0, w, bandY2);
  // Duplicate middle band for Slot 3 (bandY1 .. bandY2 placed at bandY2)
  ctx.drawImage(baseStrip, 0, bandY1, w, bandH, 0, bandY2, w, bandH);
  // Slot 4 + Footer (bandY2 .. h placed at bandY2 + bandH)
  ctx.drawImage(baseStrip, 0, bandY2, w, h - bandY2, 0, bandY2 + bandH, w, h - bandY2);

  const [s1, s2, s3] = frame.slots3;
  const scaleY = (yNorm: number) => (yNorm * h) / newH;
  const shiftY = (yNorm: number) => (yNorm * h + bandH) / newH;

  const slots4: NormalizedRect[] = [
    { x: s1.x, y: scaleY(s1.y), w: s1.w, h: (s1.h * h) / newH },
    { x: s2.x, y: scaleY(s2.y), w: s2.w, h: (s2.h * h) / newH },
    { x: s2.x, y: shiftY(s2.y), w: s2.w, h: (s2.h * h) / newH },
    { x: s3.x, y: shiftY(s3.y), w: s3.w, h: (s3.h * h) / newH },
  ];

  return { canvas: extended, slots: slots4 };
}

/**
 * Surgical Slot-Bounded Chroma Key:
 * Removes green screen placeholder pixels ONLY inside each photo slot region
 * (seeded & constrained to each slot) with soft alpha edge feathering and
 * green-spill suppression so frame holly leaves, green stockings, and pine
 * backgrounds stay 100% intact.
 */
function applySlotBoundedChromaKey(
  stripCanvas: HTMLCanvasElement,
  slots: NormalizedRect[],
  frame: PhotoboothFrame
): HTMLCanvasElement {
  const w = stripCanvas.width;
  const h = stripCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return stripCanvas;

  ctx.drawImage(stripCanvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const [kr, kg, kb] = frame.keyColor;
  const { minGreenness, maxColorDist, softEdgeRange } = frame.keyConfig;

  // Pad search box slightly around each slot to catch exact rounded corners
  const padX = Math.max(8, Math.round(w * 0.025));
  const padY = Math.max(8, Math.round(h * 0.012));

  for (const slot of slots) {
    const rx1 = Math.max(0, Math.floor(slot.x * w) - padX);
    const ry1 = Math.max(0, Math.floor(slot.y * h) - padY);
    const rx2 = Math.min(w - 1, Math.ceil((slot.x + slot.w) * w) + padX);
    const ry2 = Math.min(h - 1, Math.ceil((slot.y + slot.h) * h) + padY);

    for (let y = ry1; y <= ry2; y++) {
      for (let x = rx1; x <= rx2; x++) {
        const idx = (y * w + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        const maxRB = Math.max(r, b);
        const greenness = g - maxRB;
        if (greenness <= 8) continue;

        const dr = r - kr;
        const dg = g - kg;
        const db = b - kb;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);

        if (greenness >= minGreenness && dist <= maxColorDist) {
          // Pure chroma green -> completely transparent
          data[idx + 3] = 0;
        } else if (
          greenness >= Math.max(12, minGreenness - softEdgeRange) &&
          dist <= maxColorDist + softEdgeRange * 1.4
        ) {
          // Anti-aliased transition fringe (around snowflakes, sparkles, candy cane rim)
          const gFactor = Math.min(
            1,
            Math.max(0, (minGreenness - greenness) / softEdgeRange)
          );
          const dFactor = Math.min(
            1,
            Math.max(0, (dist - maxColorDist) / (softEdgeRange * 1.4))
          );
          const alphaKeep = Math.max(gFactor, dFactor);
          data[idx + 3] = Math.round(data[idx + 3] * alphaKeep);

          // Suppress neon-green color spill on semi-transparent border pixels
          if (data[idx + 3] > 0) {
            data[idx + 1] = Math.min(g, Math.round(maxRB * 1.04 + 6));
          }
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

/**
 * Loads, crops, optionally extends to 4 poses, and chroma-keys a frame.
 * Results are cached for instant switching and rendering.
 */
export function getPreparedFrame(
  frame: PhotoboothFrame,
  poseCount: 3 | 4
): Promise<PreparedFrameData> {
  const cacheKey = `${frame.id}_${poseCount}`;
  const existing = preparedFrameCache.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    const img = await loadImage(frame.assetUrl);
    // Normalize all strips to crisp high-resolution 680px width
    const baseStrip = extractCroppedStrip(img, frame, 680);
    const { canvas: sizedStrip, slots } = buildStripForPoseCount(baseStrip, frame, poseCount);
    const keyedCanvas = applySlotBoundedChromaKey(sizedStrip, slots, frame);

    // Build a small crisp thumbnail preview (using unkeyed cropped strip so users see the frame clearly)
    const thumbCanvas = document.createElement('canvas');
    const thumbW = 200;
    const thumbH = Math.round((sizedStrip.height / sizedStrip.width) * thumbW);
    thumbCanvas.width = thumbW;
    thumbCanvas.height = thumbH;
    const tCtx = thumbCanvas.getContext('2d');
    if (tCtx) {
      tCtx.drawImage(sizedStrip, 0, 0, thumbW, thumbH);
    }

    return {
      keyedCanvas,
      previewDataUrl: thumbCanvas.toDataURL('image/jpeg', 0.88),
      width: keyedCanvas.width,
      height: keyedCanvas.height,
      slots,
    };
  })();

  preparedFrameCache.set(cacheKey, promise);
  return promise;
}

/**
 * Draws an image with CSS `object-fit: cover` math inside target rect.
 */
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  srcW: number,
  srcH: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const srcRatio = srcW / srcH;
  const dstRatio = dw / dh;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (srcRatio > dstRatio) {
    sw = srcH * dstRatio;
    sx = (srcW - sw) / 2;
  } else {
    sh = srcW / dstRatio;
    sy = (srcH - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

export interface RenderPhotostripOptions {
  frame: PhotoboothFrame;
  poseCount: 3 | 4;
  photos: string[];
  backgroundColor: string;
  backdropStyle: StripBackdropStyle;
  stickers: PlacedSticker[];
  /** Scale multiplier for final download vs preview (default 1) */
  exportScale?: number;
}

/**
 * Renders the full photobooth output onto a Canvas:
 * 1. Custom background color (never altering photo subjects or frame decorations)
 * 2. Subtle festive backdrop polish + soft card elevation shadow
 * 3. Captured webcam photos fitted cleanly behind each chroma-keyed green window
 * 4. Original chroma-keyed Christmas frame layered seamlessly on top
 * 5. All user-placed Christmas stickers at exact position, scale, and rotation
 */
export async function renderPhotostripToCanvas(
  targetCanvas: HTMLCanvasElement,
  options: RenderPhotostripOptions
): Promise<{ width: number; height: number }> {
  const {
    frame,
    poseCount,
    photos,
    backgroundColor,
    backdropStyle,
    stickers,
    exportScale = 1,
  } = options;

  const prepared = await getPreparedFrame(frame, poseCount);
  const stripW = prepared.width * exportScale;
  const stripH = prepared.height * exportScale;

  // Backdrop padding around the photostrip so custom background colors frame the strip beautifully
  const padX = Math.round(stripW * (backdropStyle === 'card' ? 0.16 : 0.045));
  const padY = Math.round(stripW * (backdropStyle === 'card' ? 0.14 : 0.045));

  const canvasW = Math.round(stripW + padX * 2);
  const canvasH = Math.round(stripH + padY * 2);

  targetCanvas.width = canvasW;
  targetCanvas.height = canvasH;

  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return { width: canvasW, height: canvasH };

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Fill customizable background color
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Subtle festive snow-dot texture on Card Backdrop (very gentle, never alters strip or photos)
  if (backdropStyle === 'card') {
    const isLightBg = isColorLight(backgroundColor);
    ctx.save();
    ctx.fillStyle = isLightBg ? 'rgba(18, 55, 42, 0.06)' : 'rgba(255, 255, 255, 0.12)';
    const dotCount = 28;
    for (let i = 0; i < dotCount; i++) {
      // Deterministic festive snow scatter around edges
      const angle = (i * 137.5 * Math.PI) / 180;
      const rx = ((Math.sin(angle * 3.1 + i) + 1) / 2) * canvasW;
      const ry = ((Math.cos(angle * 2.3 + i * 1.7) + 1) / 2) * canvasH;
      const r = (2.5 + (i % 4) * 1.4) * exportScale;
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Soft drop shadow behind the physical photostrip
  ctx.save();
  ctx.shadowColor = 'rgba(12, 24, 18, 0.28)';
  ctx.shadowBlur = 32 * exportScale;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 14 * exportScale;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(padX, padY, stripW, stripH);
  ctx.restore();

  // 3. Draw each captured photo behind its corresponding chroma-keyed slot
  const loadedPhotos = await Promise.all(
    photos.map((src) => (src ? loadImage(src).catch(() => null) : Promise.resolve(null)))
  );

  ctx.save();
  // Clip strictly inside the photostrip footprint
  ctx.beginPath();
  ctx.rect(padX, padY, stripW, stripH);
  ctx.clip();

  // Bleed each photo slightly under the frame border (6px) so zero hairline gap appears
  const bleed = Math.round(7 * exportScale);

  for (let i = 0; i < prepared.slots.length; i++) {
    const slot = prepared.slots[i];
    const sx = padX + Math.floor(slot.x * stripW) - bleed;
    const sy = padY + Math.floor(slot.y * stripH) - bleed;
    const sw = Math.ceil(slot.w * stripW) + bleed * 2;
    const sh = Math.ceil(slot.h * stripH) + bleed * 2;

    const photoImg = loadedPhotos[i];
    if (photoImg) {
      drawImageCover(
        ctx,
        photoImg,
        photoImg.naturalWidth || photoImg.width,
        photoImg.naturalHeight || photoImg.height,
        sx,
        sy,
        sw,
        sh
      );
    } else {
      // Clean festive placeholder surface if a slot is not yet captured
      ctx.fillStyle = '#E8EFEA';
      ctx.fillRect(sx, sy, sw, sh);
    }
  }

  // 4. Composite the chroma-keyed original frame cleanly ON TOP of the photos
  ctx.drawImage(prepared.keyedCanvas, padX, padY, stripW, stripH);
  ctx.restore();

  // 5. Render all free-placed Christmas stickers
  if (stickers.length > 0) {
    const loadedStickers = await Promise.all(
      stickers.map((st) => loadImage(st.src).catch(() => null))
    );

    for (let i = 0; i < stickers.length; i++) {
      const st = stickers[i];
      const stImg = loadedStickers[i];
      if (!stImg) continue;

      const drawW = st.widthRatio * canvasW;
      const drawH = drawW / (st.aspectRatio || 1);
      const cx = st.x * canvasW;
      const cy = st.y * canvasH;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((st.rotation * Math.PI) / 180);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
      ctx.shadowBlur = 10 * exportScale;
      ctx.shadowOffsetY = 4 * exportScale;
      ctx.drawImage(stImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }
  }

  return { width: canvasW, height: canvasH };
}

/**
 * Exports a high-resolution PNG Blob using canvas.toBlob().
 */
export async function exportPhotostripPngBlob(
  options: Omit<RenderPhotostripOptions, 'exportScale'>
): Promise<Blob> {
  const exportCanvas = document.createElement('canvas');
  await renderPhotostripToCanvas(exportCanvas, {
    ...options,
    exportScale: 1.5,
  });

  return new Promise<Blob>((resolve, reject) => {
    exportCanvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to generate PNG image blob.'));
      },
      'image/png',
      1.0
    );
  });
}

function isColorLight(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

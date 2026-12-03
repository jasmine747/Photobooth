import { loadImage } from './chromaKey';

export interface StickerDefinition {
  id: string;
  name: string;
  category: 'props' | 'christmas';
  src: string;
  aspectRatio: number;
}

interface PropSliceSpec {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const STICKER_SHEET_URL = '/assets/aistudio/stiker_9554c239.jpg';

// Verified pixel bounding boxes from /public/assets/aistudio/stiker_9554c239.jpg (2752x1536)
const PROP_SLICES: PropSliceSpec[] = [
  { id: 'prop-santa-hat-1', name: 'Santa Hat', x: 744, y: 58, w: 616, h: 604 },
  { id: 'prop-reindeer-glasses', name: 'Reindeer Glasses', x: 1952, y: 32, w: 768, h: 664 },
  { id: 'prop-tree-glasses', name: 'Tree Glasses', x: 36, y: 448, w: 724, h: 584 },
  { id: 'prop-holly-mask', name: 'Holly Mask', x: 32, y: 18, w: 804, h: 438 },
  { id: 'prop-candy-shades', name: 'Candy Shades', x: 2000, y: 696, w: 716, h: 300 },
  { id: 'prop-bow-tie', name: 'Snowflake Bow', x: 32, y: 1040, w: 732, h: 440 },
  { id: 'prop-mittens', name: 'Cozy Mittens', x: 760, y: 976, w: 600, h: 516 },
  { id: 'prop-bells-ribbon', name: 'Jingle Ribbon', x: 1404, y: 1052, w: 444, h: 436 },
  { id: 'prop-mustache', name: 'Snowy Mustache', x: 768, y: 704, w: 584, h: 232 },
  { id: 'prop-ho-ho-ho', name: 'Merry Christmas', x: 1836, y: 1024, w: 556, h: 460 },
  { id: 'prop-santas-helper', name: "Santa's Helper", x: 2376, y: 1004, w: 376, h: 524 },
  { id: 'prop-santa-hat-2', name: 'Tilted Santa Hat', x: 1408, y: 28, w: 576, h: 592 },
];

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

/**
 * Custom crisp SVG Christmas stickers covering every requested holiday motif:
 * Santa, Snowman, Christmas Tree, Reindeer, Candy Cane, Stars, Snowflakes, Gingerbread, Wreath.
 */
export const CHRISTMAS_SVG_STICKERS: StickerDefinition[] = [
  {
    id: 'svg-santa',
    name: 'Santa Claus',
    category: 'christmas',
    aspectRatio: 1,
    src: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
        <circle cx="80" cy="88" r="52" fill="#FFF" stroke="#1E293B" stroke-width="5"/>
        <circle cx="80" cy="82" r="34" fill="#FCD5B8" stroke="#1E293B" stroke-width="4"/>
        <path d="M40 72 C44 26, 110 20, 126 62 L134 74 C118 68, 52 68, 40 72 Z" fill="#C81E2E" stroke="#1E293B" stroke-width="5" stroke-linejoin="round"/>
        <rect x="34" y="60" width="92" height="18" rx="9" fill="#FFFFFF" stroke="#1E293B" stroke-width="4.5"/>
        <circle cx="132" cy="60" r="12" fill="#FFFFFF" stroke="#1E293B" stroke-width="4.5"/>
        <path d="M44 92 C44 134, 116 134, 116 92 C104 102, 56 102, 44 92 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4.5" stroke-linejoin="round"/>
        <circle cx="67" cy="84" r="4.5" fill="#1E293B"/>
        <circle cx="93" cy="84" r="4.5" fill="#1E293B"/>
        <circle cx="58" cy="92" r="6" fill="#F48B94" opacity="0.7"/>
        <circle cx="102" cy="92" r="6" fill="#F48B94" opacity="0.7"/>
        <circle cx="80" cy="91" r="6.5" fill="#D93848" stroke="#1E293B" stroke-width="3"/>
        <path d="M58 99 Q70 92 80 100 Q90 92 102 99 Q92 110 80 104 Q68 110 58 99 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
      </svg>
    `),
  },
  {
    id: 'svg-snowman',
    name: 'Snowman',
    category: 'christmas',
    aspectRatio: 0.85,
    src: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 165">
        <circle cx="70" cy="118" r="38" fill="#FFFFFF" stroke="#1E293B" stroke-width="5"/>
        <circle cx="70" cy="66" r="28" fill="#FFFFFF" stroke="#1E293B" stroke-width="5"/>
        <rect x="44" y="34" width="52" height="9" rx="4.5" fill="#1E293B"/>
        <rect x="52" y="12" width="36" height="24" rx="4" fill="#1E293B"/>
        <rect x="52" y="27" width="36" height="6" fill="#C81E2E"/>
        <path d="M44 86 Q70 98 96 86 L92 98 Q70 108 48 98 Z" fill="#C81E2E" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
        <rect x="78" y="92" width="12" height="24" rx="5" fill="#C81E2E" stroke="#1E293B" stroke-width="4"/>
        <circle cx="60" cy="60" r="4" fill="#1E293B"/>
        <circle cx="80" cy="60" r="4" fill="#1E293B"/>
        <polygon points="70,65 92,70 70,75" fill="#F97316" stroke="#1E293B" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="70" cy="112" r="4.5" fill="#14532D"/>
        <circle cx="70" cy="128" r="4.5" fill="#14532D"/>
        <path d="M34 106 L14 92 M22 98 L16 86" stroke="#78350F" stroke-width="5" stroke-linecap="round"/>
        <path d="M106 106 L126 92 M118 98 L124 86" stroke="#78350F" stroke-width="5" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'svg-tree',
    name: 'Christmas Tree',
    category: 'christmas',
    aspectRatio: 0.85,
    src: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 165">
        <rect x="58" y="130" width="24" height="24" rx="4" fill="#854D0E" stroke="#1E293B" stroke-width="4.5"/>
        <polygon points="70,22 24,84 116,84" fill="#166534" stroke="#1E293B" stroke-width="5" stroke-linejoin="round"/>
        <polygon points="70,48 18,112 122,112" fill="#15803D" stroke="#1E293B" stroke-width="5" stroke-linejoin="round"/>
        <polygon points="70,74 14,136 126,136" fill="#16A34A" stroke="#1E293B" stroke-width="5" stroke-linejoin="round"/>
        <polygon points="70,6 75,18 88,18 78,26 82,38 70,30 58,38 62,26 52,18 65,18" fill="#FACC15" stroke="#1E293B" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="58" cy="68" r="6" fill="#DC2626" stroke="#1E293B" stroke-width="3"/>
        <circle cx="84" cy="76" r="6" fill="#FACC15" stroke="#1E293B" stroke-width="3"/>
        <circle cx="48" cy="102" r="6.5" fill="#60A5FA" stroke="#1E293B" stroke-width="3"/>
        <circle cx="74" cy="98" r="6.5" fill="#DC2626" stroke="#1E293B" stroke-width="3"/>
        <circle cx="96" cy="106" r="6" fill="#F472B6" stroke="#1E293B" stroke-width="3"/>
        <circle cx="40" cy="124" r="6.5" fill="#FACC15" stroke="#1E293B" stroke-width="3"/>
        <circle cx="70" cy="122" r="6.5" fill="#60A5FA" stroke="#1E293B" stroke-width="3"/>
        <circle cx="100" cy="125" r="6.5" fill="#DC2626" stroke="#1E293B" stroke-width="3"/>
      </svg>
    `),
  },
  {
    id: 'svg-reindeer',
    name: 'Reindeer',
    category: 'christmas',
    aspectRatio: 1,
    src: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
        <path d="M52 56 C44 30, 32 22, 24 18 M44 38 L24 38 M48 48 L60 30" fill="none" stroke="#78350F" stroke-width="8" stroke-linecap="round"/>
        <path d="M108 56 C116 30, 128 22, 136 18 M116 38 L136 38 M112 48 L100 30" fill="none" stroke="#78350F" stroke-width="8" stroke-linecap="round"/>
        <ellipse cx="42" cy="72" rx="18" ry="10" transform="rotate(-20 42 72)" fill="#92400E" stroke="#1E293B" stroke-width="4.5"/>
        <ellipse cx="118" cy="72" rx="18" ry="10" transform="rotate(20 118 72)" fill="#92400E" stroke="#1E293B" stroke-width="4.5"/>
        <ellipse cx="80" cy="96" rx="44" ry="42" fill="#B45309" stroke="#1E293B" stroke-width="5"/>
        <ellipse cx="80" cy="112" rx="28" ry="22" fill="#FDE68A" stroke="#1E293B" stroke-width="4"/>
        <circle cx="63" cy="84" r="5" fill="#1E293B"/>
        <circle cx="97" cy="84" r="5" fill="#1E293B"/>
        <circle cx="80" cy="102" r="11" fill="#DC2626" stroke="#1E293B" stroke-width="4"/>
        <circle cx="76" cy="98" r="3" fill="#FCA5A5"/>
        <path d="M68 118 Q80 128 92 118" fill="none" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'svg-candy-cane',
    name: 'Candy Cane',
    category: 'christmas',
    aspectRatio: 0.72,
    src: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 115 160">
        <defs>
          <clipPath id="caneClip">
            <path d="M40 62 C40 30, 86 30, 86 62 L86 140 C86 150, 66 150, 66 140 L66 64 C66 52, 60 52, 60 62 C60 72, 40 72, 40 62 Z"/>
          </clipPath>
        </defs>
        <path d="M40 62 C40 30, 86 30, 86 62 L86 140 C86 150, 66 150, 66 140 L66 64 C66 52, 60 52, 60 62 C60 72, 40 72, 40 62 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="8"/>
        <g clip-path="url(#caneClip)">
          <rect x="20" y="20" width="90" height="140" fill="#FFFFFF"/>
          <path d="M20 35 L105 12 M20 65 L105 42 M20 95 L105 72 M20 125 L105 102 M20 155 L105 132" stroke="#DC2626" stroke-width="14"/>
        </g>
        <path d="M40 62 C40 30, 86 30, 86 62 L86 140 C86 150, 66 150, 66 140 L66 64 C66 52, 60 52, 60 62 C60 72, 40 72, 40 62 Z" fill="none" stroke="#1E293B" stroke-width="5"/>
        <path d="M58 84 L38 74 L42 96 Z M94 84 L112 74 L108 96 Z" fill="#15803D" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="76" cy="86" r="9" fill="#16A34A" stroke="#1E293B" stroke-width="4"/>
      </svg>
    `),
  },
  {
    id: 'svg-stars',
    name: 'Golden Stars',
    category: 'christmas',
    aspectRatio: 1.1,
    src: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 165 150">
        <polygon points="84,14 96,48 132,48 103,70 114,104 84,83 54,104 65,70 36,48 72,48" fill="#FACC15" stroke="#1E293B" stroke-width="5" stroke-linejoin="round"/>
        <polygon points="34,90 40,106 56,106 43,116 48,132 34,122 20,132 25,116 12,106 28,106" fill="#FDE047" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="134,88 140,102 154,102 143,110 147,124 134,116 121,124 125,110 114,102 128,102" fill="#FBBF24" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
      </svg>
    `),
  },
  {
    id: 'svg-snowflake',
    name: 'Snowflake',
    category: 'christmas',
    aspectRatio: 1,
    src: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
        <g stroke="#38BDF8" stroke-width="10" stroke-linecap="round" fill="none">
          <line x1="80" y1="16" x2="80" y2="144"/>
          <line x1="25" y1="48" x2="135" y2="112"/>
          <line x1="135" y1="48" x2="25" y2="112"/>
          <polyline points="64,32 80,46 96,32"/>
          <polyline points="64,128 80,114 96,128"/>
          <polyline points="46,42 52,62 32,68"/>
          <polyline points="114,118 108,98 128,92"/>
          <polyline points="114,42 108,62 128,68"/>
          <polyline points="46,118 52,98 32,92"/>
        </g>
        <g stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" fill="none">
          <line x1="80" y1="22" x2="80" y2="138"/>
          <line x1="30" y1="51" x2="130" y2="109"/>
          <line x1="130" y1="51" x2="30" y2="109"/>
        </g>
        <circle cx="80" cy="80" r="14" fill="#E0F2FE" stroke="#0284C7" stroke-width="5"/>
      </svg>
    `),
  },
  {
    id: 'svg-gingerbread',
    name: 'Gingerbread',
    category: 'christmas',
    aspectRatio: 0.9,
    src: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 160">
        <circle cx="72" cy="40" r="24" fill="#B45309" stroke="#1E293B" stroke-width="5"/>
        <path d="M52 62 L24 72 C16 75, 20 90, 30 88 L50 82 L44 136 C43 146, 58 148, 62 138 L72 114 L82 138 C86 148, 101 146, 100 136 L94 82 L114 88 C124 90, 128 75, 120 72 L92 62 Z" fill="#B45309" stroke="#1E293B" stroke-width="5" stroke-linejoin="round"/>
        <circle cx="63" cy="36" r="4" fill="#FFFFFF"/>
        <circle cx="81" cy="36" r="4" fill="#FFFFFF"/>
        <path d="M62 47 Q72 56 82 47" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
        <circle cx="72" cy="78" r="5" fill="#DC2626" stroke="#1E293B" stroke-width="2.5"/>
        <circle cx="72" cy="95" r="5" fill="#16A34A" stroke="#1E293B" stroke-width="2.5"/>
        <path d="M27 77 L34 85 M117 77 L110 85" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'svg-wreath',
    name: 'Holly Wreath',
    category: 'christmas',
    aspectRatio: 1,
    src: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
        <circle cx="80" cy="84" r="46" fill="none" stroke="#166534" stroke-width="28"/>
        <circle cx="80" cy="84" r="46" fill="none" stroke="#15803D" stroke-width="18" stroke-dasharray="18 10"/>
        <circle cx="80" cy="84" r="59" fill="none" stroke="#1E293B" stroke-width="4.5"/>
        <circle cx="80" cy="84" r="33" fill="none" stroke="#1E293B" stroke-width="4.5"/>
        <path d="M80 34 L54 16 L48 44 Z M80 34 L106 16 L112 44 Z" fill="#DC2626" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
        <path d="M72 40 L60 64 L74 58 Z M88 40 L100 64 L86 58 Z" fill="#B91C1C" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="80" cy="34" r="9" fill="#EF4444" stroke="#1E293B" stroke-width="4"/>
        <circle cx="38" cy="84" r="6" fill="#DC2626" stroke="#1E293B" stroke-width="3"/>
        <circle cx="122" cy="84" r="6" fill="#DC2626" stroke="#1E293B" stroke-width="3"/>
        <circle cx="80" cy="130" r="6" fill="#FACC15" stroke="#1E293B" stroke-width="3"/>
      </svg>
    `),
  },
];

let propStickersPromise: Promise<StickerDefinition[]> | null = null;

/**
 * Removes ONLY exterior white background connected to the outer border of each cropped prop,
 * preserving interior white parts (Santa hat fur trim, speech bubble fill, snowy mustache).
 */
function removeExteriorWhite(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const visited = new Uint8Array(w * h);

  const isNearWhite = (idx: number) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    return r > 234 && g > 234 && b > 234;
  };

  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueue = (x: number, y: number) => {
    const pos = y * w + x;
    if (visited[pos]) return;
    if (!isNearWhite(pos * 4)) return;
    visited[pos] = 1;
    queue[tail++] = pos;
  };

  // Seed flood fill from all 4 outer borders
  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    data[pos * 4 + 3] = 0;

    const x = pos % w;
    const y = (pos - x) / w;

    if (x > 0) enqueue(x - 1, y);
    if (x < w - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < h - 1) enqueue(x, y + 1);
  }

  // Softly feather 1px rim pixels touching transparent exterior
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const pos = y * w + x;
      if (visited[pos]) continue;
      if (
        visited[pos - 1] ||
        visited[pos + 1] ||
        visited[pos - w] ||
        visited[pos + w]
      ) {
        const idx = pos * 4;
        const avg = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        if (avg > 218) {
          data[idx + 3] = Math.round(data[idx + 3] * 0.35);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Slices all 12 Christmas props out of the user's attached stiker_9554c239.jpg
 * with crisp transparent backgrounds via Canvas flood-fill.
 */
export function loadExtractedPropStickers(): Promise<StickerDefinition[]> {
  if (propStickersPromise) return propStickersPromise;

  propStickersPromise = (async () => {
    try {
      const sheet = await loadImage(STICKER_SHEET_URL);
      const results: StickerDefinition[] = [];

      for (const spec of PROP_SLICES) {
        const maxSide = 260;
        const scale = Math.min(1, maxSide / Math.max(spec.w, spec.h));
        const cw = Math.max(40, Math.round(spec.w * scale));
        const ch = Math.max(40, Math.round(spec.h * scale));

        const c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        if (!ctx) continue;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(sheet, spec.x, spec.y, spec.w, spec.h, 0, 0, cw, ch);

        removeExteriorWhite(c);

        results.push({
          id: spec.id,
          name: spec.name,
          category: 'props',
          src: c.toDataURL('image/png'),
          aspectRatio: cw / ch,
        });
      }

      return results;
    } catch {
      return [];
    }
  })();

  return propStickersPromise;
}

export interface NormalizedRect {
  /** Normalized 0..1 relative to cropped strip dimensions */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PhotoboothFrame {
  id: string;
  name: string;
  subtitle: string;
  assetUrl: string;
  accentColor: string;
  /** Crop rectangle in original image pixels */
  crop: {
    x: number;
    y: number;
    w: number;
    h: number;
    /** Optional tiny straightening rotation in degrees */
    rotateDeg?: number;
  };
  /** Target chroma green RGB sampled from this frame's placeholder windows */
  keyColor: [number, number, number];
  /** Tolerance tuning for chroma key removal */
  keyConfig: {
    minGreenness: number;
    maxColorDist: number;
    softEdgeRange: number;
  };
  /** 3 green window rects in normalized 0..1 coordinates of the cropped strip */
  slots3: [NormalizedRect, NormalizedRect, NormalizedRect];
  /** Vertical band (0..1 of cropped strip height) around slot 2 that repeats cleanly for 4-pose mode */
  middleBand: {
    yStart: number;
    yEnd: number;
  };
}

export interface BackgroundPreset {
  id: string;
  label: string;
  color: string;
  group: 'classic' | 'pastel';
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  { id: 'crimson', label: 'Crimson Red', color: '#B91C2E', group: 'classic' },
  { id: 'pine', label: 'Pine Green', color: '#144533', group: 'classic' },
  { id: 'snow', label: 'Snow White', color: '#FFFFFF', group: 'classic' },
  { id: 'rose', label: 'Berry Pink', color: '#E86A92', group: 'classic' },
  { id: 'winter-blue', label: 'Winter Blue', color: '#2B6CB0', group: 'classic' },
  { id: 'plum', label: 'Sugar Plum', color: '#6B46C1', group: 'classic' },
  { id: 'pastel-blush', label: 'Pastel Blush', color: '#FADADD', group: 'pastel' },
  { id: 'pastel-mint', label: 'Pastel Mint', color: '#D4F0E7', group: 'pastel' },
  { id: 'pastel-sky', label: 'Pastel Sky', color: '#D6E8FA', group: 'pastel' },
  { id: 'pastel-lavender', label: 'Pastel Lilac', color: '#E6DCF8', group: 'pastel' },
  { id: 'pastel-cream', label: 'Warm Cream', color: '#F7EFE2', group: 'pastel' },
  { id: 'pastel-peach', label: 'Pastel Peach', color: '#FCE1CB', group: 'pastel' },
];

export const PHOTOBOOTH_FRAMES: PhotoboothFrame[] = [
  {
    id: 'jolly-season',
    name: 'Jolly Season',
    subtitle: 'Candy cane & Santa',
    assetUrl: '/assets/aistudio/frame1_c5ae5573.jpg',
    accentColor: '#B91C2E',
    // Straightened & trimmed neatly inside the red/cream strip edges
    crop: {
      x: 506,
      y: 178,
      w: 622,
      h: 2102,
      rotateDeg: -0.55,
    },
    keyColor: [10, 241, 1],
    keyConfig: {
      minGreenness: 52,
      maxColorDist: 145,
      softEdgeRange: 42,
    },
    slots3: [
      { x: 0.195, y: 0.048, w: 0.585, h: 0.206 },
      { x: 0.188, y: 0.296, w: 0.585, h: 0.215 },
      { x: 0.178, y: 0.554, w: 0.585, h: 0.228 },
    ],
    middleBand: {
      yStart: 0.273,
      yEnd: 0.530,
    },
  },
  {
    id: 'let-it-snow',
    name: 'Let It Snow',
    subtitle: 'Frosty blue & puppy',
    assetUrl: '/assets/aistudio/frame2_cb933645.jpg',
    accentColor: '#2B6CB0',
    crop: {
      x: 901,
      y: 314,
      w: 426,
      h: 1544,
      rotateDeg: -0.82,
    },
    keyColor: [28, 143, 68],
    keyConfig: {
      minGreenness: 26,
      maxColorDist: 88,
      softEdgeRange: 30,
    },
    slots3: [
      { x: 0.200, y: 0.040, w: 0.652, h: 0.217 },
      { x: 0.195, y: 0.292, w: 0.652, h: 0.217 },
      { x: 0.190, y: 0.544, w: 0.652, h: 0.218 },
    ],
    middleBand: {
      yStart: 0.276,
      yEnd: 0.526,
    },
  },
  {
    id: 'happy-holidays',
    name: 'Happy Holidays',
    subtitle: 'Pine green & Santa cat',
    assetUrl: '/assets/aistudio/frame3_b69e2cf8.jpg',
    accentColor: '#144533',
    crop: {
      x: 486,
      y: 278,
      w: 462,
      h: 1410,
      rotateDeg: 0,
    },
    keyColor: [25, 247, 4],
    keyConfig: {
      minGreenness: 58,
      maxColorDist: 148,
      softEdgeRange: 44,
    },
    slots3: [
      { x: 0.174, y: 0.052, w: 0.588, h: 0.215 },
      { x: 0.172, y: 0.308, w: 0.588, h: 0.220 },
      { x: 0.172, y: 0.570, w: 0.588, h: 0.231 },
    ],
    middleBand: {
      yStart: 0.286,
      yEnd: 0.548,
    },
  },
  {
    id: 'merry-and-bright',
    name: 'Merry & Bright',
    subtitle: 'Pearl ivory & velvet bows',
    assetUrl: '/assets/aistudio/frame4_abe9ae1d.png',
    accentColor: '#9A2530',
    crop: {
      x: 19,
      y: 6,
      w: 170,
      h: 485,
      rotateDeg: 0,
    },
    keyColor: [27, 226, 13],
    keyConfig: {
      minGreenness: 48,
      maxColorDist: 138,
      softEdgeRange: 42,
    },
    slots3: [
      { x: 0.165, y: 0.048, w: 0.665, h: 0.220 },
      { x: 0.155, y: 0.304, w: 0.675, h: 0.210 },
      { x: 0.155, y: 0.548, w: 0.670, h: 0.212 },
    ],
    middleBand: {
      yStart: 0.285,
      yEnd: 0.525,
    },
  },
];

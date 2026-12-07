export type AlbumPhotoId =
  | 'park_2579'
  | 'birthday_2580'
  | 'seaside_2581'
  | 'family_2582';

export interface NormalizedRect {
  /** Normalized 0..1 coordinates relative to the raw photograph image */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface NormalizedFaceOval {
  /** Center & radii in normalized 0..1 coordinates relative to the raw photograph */
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotRad?: number;
  role: 'wife' | 'daughter';
}

export interface VintagePhotoConfig {
  id: AlbumPhotoId;
  src: string;
  titleZh: string;
  titleEn: string;
  dateZh: string;
  dateEn: string;
  dateCode: string;
  captionZh: string;
  captionEn: string;
  locationZh: string;
  locationEn: string;
  /** Only protagonist's two eyes and mouth (family_2582.png) */
  protagonistRedactions?: {
    leftEye: NormalizedRect;
    rightEye: NormalizedRect;
    mouth: NormalizedRect;
  };
  /** Wife & daughter facial features: gaze/cursor-evading blur mask */
  evadingFaces: NormalizedFaceOval[];
}

export const VINTAGE_PHOTOS: Record<AlbumPhotoId, VintagePhotoConfig> = {
  birthday_2580: {
    id: 'birthday_2580',
    src: '/textures/photos/birthday_2580.png',
    titleZh: '生日留念（2580）',
    titleEn: '25th Birthday (2580)',
    dateZh: '2580年10月28日',
    dateEn: 'Oct 28, 2580',
    dateCode: '2580-10-28',
    captionZh: '2580年10月28日 · 二十五岁生日留念（客厅餐桌）',
    captionEn: 'Oct 28, 2580 · 25th Birthday at Home',
    locationZh: '西区4栋304室',
    locationEn: 'West Sector Bldg. 4, Apt. 304',
    evadingFaces: [
      { cx: 0.486, cy: 0.264, rx: 0.086, ry: 0.132, rotRad: -0.17, role: 'wife' },
    ],
  },
  family_2582: {
    id: 'family_2582',
    src: '/textures/photos/family_2582.png',
    titleZh: '客厅合影（2582）',
    titleEn: 'Living Room Portrait (2582)',
    dateZh: '2582年6月15日',
    dateEn: 'June 15, 2582',
    dateCode: '2582-06-15',
    captionZh: '2582年6月15日 · 客厅合影',
    captionEn: 'June 15, 2582 · Living Room Family Portrait',
    locationZh: '西区4栋304室',
    locationEn: 'West Sector Bldg. 4, Apt. 304',
    protagonistRedactions: {
      // Measured directly on family_2582.png (1448x1086): covers ONLY protagonist's two eyes and mouth
      leftEye: { x: 0.376, y: 0.106, w: 0.048, h: 0.032 },
      rightEye: { x: 0.436, y: 0.114, w: 0.045, h: 0.032 },
      mouth: { x: 0.393, y: 0.183, w: 0.062, h: 0.032 },
    },
    evadingFaces: [
      { cx: 0.592, cy: 0.280, rx: 0.068, ry: 0.098, rotRad: -0.21, role: 'wife' },
      { cx: 0.494, cy: 0.758, rx: 0.060, ry: 0.088, rotRad: 0, role: 'daughter' },
    ],
  },
  seaside_2581: {
    id: 'seaside_2581',
    src: '/textures/photos/seaside_2581.png',
    titleZh: '海边木栈道（2581）',
    titleEn: 'Coastal Boardwalk (2581)',
    dateZh: '2581年8月9日',
    dateEn: 'Aug 9, 2581',
    dateCode: '2581-08-09',
    captionZh: '2581年8月9日 · 阴天海边木栈道',
    captionEn: 'Aug 9, 2581 · Overcast Coastal Boardwalk',
    locationZh: '北海岸栈道',
    locationEn: 'North Shore Boardwalk',
    evadingFaces: [
      { cx: 0.578, cy: 0.196, rx: 0.058, ry: 0.084, rotRad: -0.24, role: 'wife' },
      { cx: 0.367, cy: 0.674, rx: 0.052, ry: 0.078, rotRad: -0.04, role: 'daughter' },
    ],
  },
  park_2579: {
    id: 'park_2579',
    src: '/textures/photos/park_2579.png',
    titleZh: '秋日公园（2579）',
    titleEn: 'Autumn Park Bench (2579)',
    dateZh: '2579年10月3日',
    dateEn: 'Oct 3, 2579',
    dateCode: '2579-10-03',
    captionZh: '2579年10月3日 · 秋日公园长椅',
    captionEn: 'Oct 3, 2579 · Autumn Park Bench',
    locationZh: '北坡林荫道',
    locationEn: 'North Slope Promenade',
    evadingFaces: [
      { cx: 0.458, cy: 0.282, rx: 0.095, ry: 0.145, rotRad: -0.21, role: 'wife' },
    ],
  },
};

export const VINTAGE_PHOTO_ORDER: AlbumPhotoId[] = [
  'birthday_2580',
  'family_2582',
  'seaside_2581',
  'park_2579',
];

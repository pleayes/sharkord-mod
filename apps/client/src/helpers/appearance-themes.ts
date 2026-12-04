import {
  DEFAULT_APPEARANCE_PREFS,
  DEFAULT_CUSTOM_THEME,
  type TAppIconStyle,
  type TAppearancePrefs,
  type TCustomThemeBase,
  type TCustomThemeConfig,
  type TUiColorTheme
} from '@/features/server/cosmetics/types';

export type TColorThemePreset = {
  id: TUiColorTheme;
  labelKey: string;
  previewGradient: string;
  accentHex: string;
  profileGradientStart: string | null;
  profileGradientEnd: string | null;
  profileBorderGlow: string | null;
};

export const COLOR_THEME_CATALOG: TColorThemePreset[] = [
  {
    id: 'default',
    labelKey: 'appearanceColorDefault',
    previewGradient: 'linear-gradient(135deg, #27272a, #09090b)',
    accentHex: '#a1a1aa',
    profileGradientStart: null,
    profileGradientEnd: null,
    profileBorderGlow: null
  },
  {
    id: 'midnight-indigo',
    labelKey: 'appearanceColorMidnightIndigo',
    previewGradient: 'linear-gradient(135deg, #312e81, #09090f)',
    accentHex: '#818cf8',
    profileGradientStart: '#1e1b4b',
    profileGradientEnd: '#09090f',
    profileBorderGlow: '#6366f1'
  },
  {
    id: 'crimson-rose',
    labelKey: 'appearanceColorCrimsonRose',
    previewGradient: 'linear-gradient(135deg, #881337, #11070a)',
    accentHex: '#fb7185',
    profileGradientStart: '#4c0519',
    profileGradientEnd: '#0f070a',
    profileBorderGlow: '#f43f5e'
  },
  {
    id: 'emerald-forest',
    labelKey: 'appearanceColorEmeraldForest',
    previewGradient: 'linear-gradient(135deg, #065f46, #070d0b)',
    accentHex: '#34d399',
    profileGradientStart: '#064e3b',
    profileGradientEnd: '#060c0a',
    profileBorderGlow: '#10b981'
  },
  {
    id: 'ocean-cyan',
    labelKey: 'appearanceColorOceanCyan',
    previewGradient: 'linear-gradient(135deg, #155e75, #060b10)',
    accentHex: '#22d3ee',
    profileGradientStart: '#0c4a6e',
    profileGradientEnd: '#070b10',
    profileBorderGlow: '#06b6d4'
  },
  {
    id: 'sunset-amber',
    labelKey: 'appearanceColorSunsetAmber',
    previewGradient: 'linear-gradient(135deg, #92400e, #120b05)',
    accentHex: '#fbbf24',
    profileGradientStart: '#451a03',
    profileGradientEnd: '#0f0a06',
    profileBorderGlow: '#f59e0b'
  },
  {
    id: 'royal-violet',
    labelKey: 'appearanceColorRoyalViolet',
    previewGradient: 'linear-gradient(135deg, #581c87, #0c0712)',
    accentHex: '#c084fc',
    profileGradientStart: '#3b0764',
    profileGradientEnd: '#0b0711',
    profileBorderGlow: '#a855f7'
  },
  {
    id: 'cherry-blossom',
    labelKey: 'appearanceColorCherryBlossom',
    previewGradient: 'linear-gradient(135deg, #9d174d, #12080d)',
    accentHex: '#f472b6',
    profileGradientStart: '#500724',
    profileGradientEnd: '#10080c',
    profileBorderGlow: '#ec4899'
  },
  {
    id: 'cyber-lime',
    labelKey: 'appearanceColorCyberLime',
    previewGradient: 'linear-gradient(135deg, #3f6212, #090d06)',
    accentHex: '#a3e635',
    profileGradientStart: '#1a2e05',
    profileGradientEnd: '#080b06',
    profileBorderGlow: '#84cc16'
  },
  {
    id: 'nordic-slate',
    labelKey: 'appearanceColorNordicSlate',
    previewGradient: 'linear-gradient(135deg, #1e293b, #090d14)',
    accentHex: '#94a3b8',
    profileGradientStart: '#1e293b',
    profileGradientEnd: '#090d14',
    profileBorderGlow: '#64748b'
  },
  {
    id: 'midnight-mint',
    labelKey: 'appearanceColorMidnightMint',
    previewGradient: 'linear-gradient(135deg, #115e59, #061010)',
    accentHex: '#2dd4bf',
    profileGradientStart: '#134e4a',
    profileGradientEnd: '#050e0e',
    profileBorderGlow: '#14b8a6'
  },
  {
    id: 'coral-sunset',
    labelKey: 'appearanceColorCoralSunset',
    previewGradient: 'linear-gradient(135deg, #9a3412, #14090a)',
    accentHex: '#fb923c',
    profileGradientStart: '#7c2d12',
    profileGradientEnd: '#120809',
    profileBorderGlow: '#f97316'
  }
];

export type TAppIconPreset = {
  id: TAppIconStyle;
  labelKey: string;
  bgStart: string;
  bgEnd: string;
  stroke: string;
};

export const APP_ICON_CATALOG: TAppIconPreset[] = [
  {
    id: 'default',
    labelKey: 'appearanceIconDefault',
    bgStart: '#27272a',
    bgEnd: '#18181b',
    stroke: '#f4f4f5'
  },
  {
    id: 'amoled',
    labelKey: 'appearanceIconAmoled',
    bgStart: '#09090b',
    bgEnd: '#000000',
    stroke: '#a1a1aa'
  },
  {
    id: 'indigo',
    labelKey: 'appearanceIconIndigo',
    bgStart: '#4f46e5',
    bgEnd: '#312e81',
    stroke: '#eef2ff'
  },
  {
    id: 'emerald',
    labelKey: 'appearanceIconEmerald',
    bgStart: '#10b981',
    bgEnd: '#064e3b',
    stroke: '#ecfdf5'
  },
  {
    id: 'rose',
    labelKey: 'appearanceIconRose',
    bgStart: '#f43f5e',
    bgEnd: '#881337',
    stroke: '#fff1f2'
  },
  {
    id: 'amber',
    labelKey: 'appearanceIconAmber',
    bgStart: '#f59e0b',
    bgEnd: '#78350f',
    stroke: '#fffbeb'
  }
];

const getColorThemePreset = (id: TUiColorTheme): TColorThemePreset =>
  COLOR_THEME_CATALOG.find((item) => item.id === id) ?? COLOR_THEME_CATALOG[0]!;

const getAppIconPreset = (id: TAppIconStyle): TAppIconPreset =>
  APP_ICON_CATALOG.find((item) => item.id === id) ?? APP_ICON_CATALOG[0]!;

const buildAppIconSvgDataUrl = (style: TAppIconStyle): string => {
  const preset = getAppIconPreset(style);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${preset.bgStart}"/><stop offset="100%" stop-color="${preset.bgEnd}"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><path d="M18 42c6-12 10-20 14-20s6 10 8 10 4-6 6-6c2 0 4 6 6 16H18Z" fill="none" stroke="${preset.stroke}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const MAX_CUSTOM_APP_ICON_LENGTH = 360_000;
const CUSTOM_APP_ICON_DATA_URL_REGEX =
  /^data:image\/(png|jpeg|webp|gif|x-icon|vnd\.microsoft\.icon);base64,[A-Za-z0-9+/=]+$/;

const isValidCustomAppIconDataUrl = (value: string): boolean =>
  value.length <= MAX_CUSTOM_APP_ICON_LENGTH &&
  CUSTOM_APP_ICON_DATA_URL_REGEX.test(value);

const processAppIconFileToDataUrl = async (file: File): Promise<string> => {
  const hasImageExtension = /\.(png|jpe?g|webp|gif|svg|ico|bmp|avif)$/i.test(
    file.name
  );

  if (!file.size || file.size > 8 * 1024 * 1024) {
    throw new Error('Invalid image file size');
  }

  if (!file.type.startsWith('image/') && !hasImageExtension) {
    throw new Error('Unsupported image file type');
  }

  if (file.type === 'image/gif' && file.size <= 256 * 1024) {
    const gifDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Could not read GIF file'));
        }
      };
      reader.onerror = () => reject(new Error('Could not read GIF file'));
      reader.readAsDataURL(file);
    });

    if (isValidCustomAppIconDataUrl(gifDataUrl)) {
      return gifDataUrl;
    }
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();

      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not decode image'));
      image.src = objectUrl;
    });

    const size = 128;
    const canvas = document.createElement('canvas');

    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }

    const srcWidth = img.naturalWidth || img.width || size;
    const srcHeight = img.naturalHeight || img.height || size;
    const cropSize = Math.min(srcWidth, srcHeight);
    const sx = Math.max(0, (srcWidth - cropSize) / 2);
    const sy = Math.max(0, (srcHeight - cropSize) / 2);

    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, size, size);

    const pngDataUrl = canvas.toDataURL('image/png');

    if (isValidCustomAppIconDataUrl(pngDataUrl)) {
      return pngDataUrl;
    }

    const webpHigh = canvas.toDataURL('image/webp', 0.9);

    if (isValidCustomAppIconDataUrl(webpHigh)) {
      return webpHigh;
    }

    return canvas.toDataURL('image/webp', 0.72);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
  const cleaned = HEX_COLOR_REGEX.test(hex) ? hex.slice(1) : '5865f2';
  const num = parseInt(cleaned, 16);

  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
};

const rgbToHex = (r: number, g: number, b: number): string => {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
};

const hslToHex = (h: number, s: number, l: number): string => {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) =>
    lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));

  return rgbToHex(255 * f(0), 255 * f(8), 255 * f(4));
};

const mixHex = (colorHex: string, baseHex: string, weight: number): string => {
  const c = hexToRgb(colorHex);
  const b = hexToRgb(baseHex);
  const w = Math.max(0, Math.min(1, weight));

  return rgbToHex(
    b.r * (1 - w) + c.r * w,
    b.g * (1 - w) + c.g * w,
    b.b * (1 - w) + c.b * w
  );
};

const getContrastingForeground = (hex: string): '#09090b' | '#ffffff' => {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  return luminance > 0.6 ? '#09090b' : '#ffffff';
};

const normalizeCustomTheme = (
  raw?: Partial<TCustomThemeConfig> | null
): TCustomThemeConfig => {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_CUSTOM_THEME,
      colors: [...DEFAULT_CUSTOM_THEME.colors]
    };
  }

  const base: TCustomThemeBase = raw.base === 'light' ? 'light' : 'dark';
  const validColors = Array.isArray(raw.colors)
    ? raw.colors.filter(
        (color): color is string =>
          typeof color === 'string' && HEX_COLOR_REGEX.test(color)
      )
    : [];
  const colors =
    validColors.length >= 2
      ? validColors.slice(0, 3)
      : [...DEFAULT_CUSTOM_THEME.colors];
  const angle =
    typeof raw.angle === 'number' && Number.isFinite(raw.angle)
      ? Math.min(360, Math.max(0, Math.round(raw.angle)))
      : DEFAULT_CUSTOM_THEME.angle;
  const intensity =
    typeof raw.intensity === 'number' && Number.isFinite(raw.intensity)
      ? Math.min(100, Math.max(0, Math.round(raw.intensity)))
      : DEFAULT_CUSTOM_THEME.intensity;

  return {
    base,
    colors,
    angle,
    intensity
  };
};

const buildCustomThemeGradient = (
  rawConfig: TCustomThemeConfig,
  mode: 'surface' | 'preview' | 'profile'
): string => {
  const config = normalizeCustomTheme(rawConfig);

  if (mode === 'preview') {
    return `linear-gradient(${config.angle}deg, ${config.colors.join(', ')})`;
  }

  const intensityRatio = config.intensity / 100;

  if (mode === 'surface') {
    const minAlpha = config.base === 'light' ? 0.03 : 0.04;
    const maxBoost = config.base === 'light' ? 0.28 : 0.44;
    const alpha = +(minAlpha + intensityRatio * maxBoost).toFixed(3);
    const stops = config.colors.map((hex) => {
      const { r, g, b } = hexToRgb(hex);

      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    });

    return `linear-gradient(${config.angle}deg, ${stops.join(', ')})`;
  }

  // 'profile': blend against dark/light card base so profile text remains readable
  const cardBase = config.base === 'light' ? '#e4e4e7' : '#09090b';
  const weight = 0.25 + intensityRatio * 0.55;
  const stops = config.colors.map((hex) => mixHex(hex, cardBase, weight));

  return `linear-gradient(${config.angle}deg, ${stops.join(', ')})`;
};

const buildCustomThemeCssVars = (rawConfig: TCustomThemeConfig) => {
  const config = normalizeCustomTheme(rawConfig);
  const primary = config.colors[0] ?? DEFAULT_CUSTOM_THEME.colors[0]!;
  const ring = config.colors[1] ?? primary;

  return {
    primary,
    primaryForeground: getContrastingForeground(primary),
    ring,
    surfaceGradient: buildCustomThemeGradient(config, 'surface')
  };
};

const generateHarmonicCustomTheme = (
  base: TCustomThemeBase
): TCustomThemeConfig => {
  const baseHue = Math.floor(Math.random() * 360);
  const offset1 = 38 + Math.floor(Math.random() * 36);
  const offset2 = 95 + Math.floor(Math.random() * 75);
  const lightness = base === 'light' ? 54 : 60;

  return {
    base,
    colors: [
      hslToHex(baseHue, 78, lightness),
      hslToHex((baseHue + offset1) % 360, 74, lightness - 4),
      hslToHex((baseHue + offset2) % 360, 76, lightness - 2)
    ],
    angle: Math.floor(Math.random() * 360),
    intensity: 55 + Math.floor(Math.random() * 31)
  };
};

const normalizeAppearancePrefs = (
  raw?: Partial<TAppearancePrefs> | null
): TAppearancePrefs => {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_APPEARANCE_PREFS,
      customTheme: {
        ...DEFAULT_CUSTOM_THEME,
        colors: [...DEFAULT_CUSTOM_THEME.colors]
      }
    };
  }

  return {
    messageDensity:
      raw.messageDensity === 'compact' ? 'compact' : 'cozy',
    messageFontSize:
      typeof raw.messageFontSize === 'number'
        ? Math.min(20, Math.max(12, Math.round(raw.messageFontSize)))
        : DEFAULT_APPEARANCE_PREFS.messageFontSize,
    messageGroupSpacing:
      typeof raw.messageGroupSpacing === 'number'
        ? Math.min(24, Math.max(8, Math.round(raw.messageGroupSpacing)))
        : DEFAULT_APPEARANCE_PREFS.messageGroupSpacing,
    showFormattingPreview:
      typeof raw.showFormattingPreview === 'boolean'
        ? raw.showFormattingPreview
        : DEFAULT_APPEARANCE_PREFS.showFormattingPreview,
    showSendButton:
      typeof raw.showSendButton === 'boolean'
        ? raw.showSendButton
        : DEFAULT_APPEARANCE_PREFS.showSendButton,
    searchIncludeThreads:
      typeof raw.searchIncludeThreads === 'boolean'
        ? raw.searchIncludeThreads
        : DEFAULT_APPEARANCE_PREFS.searchIncludeThreads,
    searchShortcutHint:
      typeof raw.searchShortcutHint === 'boolean'
        ? raw.searchShortcutHint
        : DEFAULT_APPEARANCE_PREFS.searchShortcutHint,
    streamerModeEnabled:
      typeof raw.streamerModeEnabled === 'boolean'
        ? raw.streamerModeEnabled
        : DEFAULT_APPEARANCE_PREFS.streamerModeEnabled,
    streamerModeHideInvites:
      typeof raw.streamerModeHideInvites === 'boolean'
        ? raw.streamerModeHideInvites
        : DEFAULT_APPEARANCE_PREFS.streamerModeHideInvites,
    streamerModeDisableSounds:
      typeof raw.streamerModeDisableSounds === 'boolean'
        ? raw.streamerModeDisableSounds
        : DEFAULT_APPEARANCE_PREFS.streamerModeDisableSounds,
    syncTheme:
      typeof raw.syncTheme === 'boolean'
        ? raw.syncTheme
        : DEFAULT_APPEARANCE_PREFS.syncTheme,
    customAppIcon:
      typeof raw.customAppIcon === 'string' &&
      isValidCustomAppIconDataUrl(raw.customAppIcon)
        ? raw.customAppIcon
        : null,
    customTheme: normalizeCustomTheme(raw.customTheme)
  };
};

export {
  buildAppIconSvgDataUrl,
  buildCustomThemeCssVars,
  buildCustomThemeGradient,
  generateHarmonicCustomTheme,
  getAppIconPreset,
  getColorThemePreset,
  getContrastingForeground,
  hexToRgb,
  normalizeAppearancePrefs,
  normalizeCustomTheme,
  processAppIconFileToDataUrl
};

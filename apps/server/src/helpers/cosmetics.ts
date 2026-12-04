import type { Unsubscribable } from '@trpc/server/observable';
import { observable, type Observable } from '@trpc/server/observable';
import { EventEmitter } from 'events';
import fs from 'fs/promises';
import path from 'path';
import { sanitizeFileName } from '../http/helpers';
import { ensureDir } from '../utils/fs';
import {
  COSMETICS_AVATARS_PATH,
  COSMETICS_BADGES_PATH,
  COSMETICS_EFFECTS_PATH,
  COSMETICS_NAMEPLATES_PATH
} from './paths';

const COSMETIC_CATEGORIES = [
  'avatars',
  'effects',
  'nameplates',
  'badges'
] as const;

type TCosmeticCategory = (typeof COSMETIC_CATEGORIES)[number];

const MAX_EQUIPPED_BADGES = 5;
const MAX_COSMETIC_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_COSMETIC_EXTENSIONS = ['.gif', '.png', '.webp'] as const;

const COSMETIC_MIME_TYPES: Record<string, string> = {
  '.gif': 'image/gif',
  '.png': 'image/png',
  '.webp': 'image/webp'
};

const PRESENCE_STATUSES = ['online', 'idle', 'dnd', 'invisible'] as const;

type TPresenceStatus = (typeof PRESENCE_STATUSES)[number];

const MAX_CUSTOM_STATUS_LENGTH = 80;
const MAX_CUSTOM_STATUS_EMOJI_LENGTH = 16;
const MIN_AVATAR_ZOOM = 100;
const MAX_AVATAR_ZOOM = 200;
const COSMETIC_HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const UI_THEME_MODES = ['system', 'light', 'ash', 'dark', 'amoled'] as const;
type TUiThemeMode = (typeof UI_THEME_MODES)[number];

const UI_COLOR_THEMES = [
  'default',
  'midnight-indigo',
  'crimson-rose',
  'emerald-forest',
  'ocean-cyan',
  'sunset-amber',
  'royal-violet',
  'cherry-blossom',
  'cyber-lime',
  'nordic-slate',
  'midnight-mint',
  'coral-sunset',
  'custom'
] as const;
type TUiColorTheme = (typeof UI_COLOR_THEMES)[number];

const CUSTOM_THEME_BASES = ['dark', 'light'] as const;
type TCustomThemeBase = (typeof CUSTOM_THEME_BASES)[number];

type TCustomThemeConfig = {
  base: TCustomThemeBase;
  colors: string[];
  angle: number;
  intensity: number;
};

const DEFAULT_CUSTOM_THEME: TCustomThemeConfig = {
  base: 'dark',
  colors: ['#5865f2', '#8b5cf6'],
  angle: 135,
  intensity: 65
};

const MAX_CUSTOM_APP_ICON_LENGTH = 360_000;
const CUSTOM_APP_ICON_DATA_URL_REGEX =
  /^data:image\/(png|jpeg|webp|gif|x-icon|vnd\.microsoft\.icon);base64,[A-Za-z0-9+/=]+$/;

const isValidCustomAppIcon = (value: string): boolean =>
  value.length <= MAX_CUSTOM_APP_ICON_LENGTH &&
  CUSTOM_APP_ICON_DATA_URL_REGEX.test(value);

const APP_ICON_STYLES = [
  'default',
  'amoled',
  'indigo',
  'emerald',
  'rose',
  'amber'
] as const;
type TAppIconStyle = (typeof APP_ICON_STYLES)[number];

const MESSAGE_DENSITIES = ['cozy', 'compact'] as const;
type TMessageDensity = (typeof MESSAGE_DENSITIES)[number];

type TAppearancePrefs = {
  messageDensity: TMessageDensity;
  messageFontSize: number;
  messageGroupSpacing: number;
  showFormattingPreview: boolean;
  showSendButton: boolean;
  searchIncludeThreads: boolean;
  searchShortcutHint: boolean;
  streamerModeEnabled: boolean;
  streamerModeHideInvites: boolean;
  streamerModeDisableSounds: boolean;
  syncTheme: boolean;
  customAppIcon: string | null;
  customTheme: TCustomThemeConfig;
};

const DEFAULT_APPEARANCE_PREFS: TAppearancePrefs = {
  messageDensity: 'cozy',
  messageFontSize: 14,
  messageGroupSpacing: 16,
  showFormattingPreview: true,
  showSendButton: true,
  searchIncludeThreads: true,
  searchShortcutHint: true,
  streamerModeEnabled: false,
  streamerModeHideInvites: true,
  streamerModeDisableSounds: true,
  syncTheme: true,
  customAppIcon: null,
  customTheme: {
    ...DEFAULT_CUSTOM_THEME,
    colors: [...DEFAULT_CUSTOM_THEME.colors]
  }
};

type TCosmeticAsset = {
  category: TCosmeticCategory;
  fileName: string;
  name: string;
  url: string;
  size: number;
  updatedAt: number;
};

type TUserCosmetics = {
  avatarDecoration: string | null;
  profileEffect: string | null;
  nameplate: string | null;
  badges: string[];
  avatarPosX: number;
  avatarPosY: number;
  avatarZoom: number;
  nameplatePosX: number;
  nameplatePosY: number;
  presenceStatus: TPresenceStatus;
  customStatusText: string | null;
  customStatusEmoji: string | null;
  profileGradientStart: string | null;
  profileGradientEnd: string | null;
  profileBorderGlow: string | null;
  uiThemeMode: TUiThemeMode;
  uiColorTheme: TUiColorTheme;
  syncThemeToProfile: boolean;
  appIconStyle: TAppIconStyle;
  appearancePrefs: TAppearancePrefs;
};

const EMPTY_USER_COSMETICS: TUserCosmetics = {
  avatarDecoration: null,
  profileEffect: null,
  nameplate: null,
  badges: [],
  avatarPosX: 50,
  avatarPosY: 50,
  avatarZoom: 100,
  nameplatePosX: 50,
  nameplatePosY: 50,
  presenceStatus: 'online',
  customStatusText: null,
  customStatusEmoji: null,
  profileGradientStart: null,
  profileGradientEnd: null,
  profileBorderGlow: null,
  uiThemeMode: 'dark',
  uiColorTheme: 'default',
  syncThemeToProfile: false,
  appIconStyle: 'default',
  appearancePrefs: { ...DEFAULT_APPEARANCE_PREFS }
};

const isPresenceStatus = (value: string): value is TPresenceStatus =>
  (PRESENCE_STATUSES as readonly string[]).includes(value);

const isUiThemeMode = (value: string): value is TUiThemeMode =>
  (UI_THEME_MODES as readonly string[]).includes(value);

const isUiColorTheme = (value: string): value is TUiColorTheme =>
  (UI_COLOR_THEMES as readonly string[]).includes(value);

const isAppIconStyle = (value: string): value is TAppIconStyle =>
  (APP_ICON_STYLES as readonly string[]).includes(value);

const isMessageDensity = (value: string): value is TMessageDensity =>
  (MESSAGE_DENSITIES as readonly string[]).includes(value);

const isValidHexColor = (value: string): boolean =>
  COSMETIC_HEX_COLOR_REGEX.test(value);

const clampInt = (
  value: number,
  min: number,
  max: number,
  fallback: number
): number => {
  if (!Number.isFinite(value)) return fallback;

  return Math.min(max, Math.max(min, Math.round(value)));
};

const normalizeCustomTheme = (raw?: unknown): TCustomThemeConfig => {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_CUSTOM_THEME,
      colors: [...DEFAULT_CUSTOM_THEME.colors]
    };
  }

  const candidate = raw as Partial<Record<string, unknown>>;
  const base: TCustomThemeBase = candidate.base === 'light' ? 'light' : 'dark';
  const rawColors = Array.isArray(candidate.colors)
    ? candidate.colors.filter(
        (color): color is string =>
          typeof color === 'string' && isValidHexColor(color)
      )
    : [];
  const colors =
    rawColors.length >= 2
      ? rawColors.slice(0, 3)
      : [...DEFAULT_CUSTOM_THEME.colors];
  const angle =
    typeof candidate.angle === 'number'
      ? clampInt(candidate.angle, 0, 360, DEFAULT_CUSTOM_THEME.angle)
      : DEFAULT_CUSTOM_THEME.angle;
  const intensity =
    typeof candidate.intensity === 'number'
      ? clampInt(candidate.intensity, 0, 100, DEFAULT_CUSTOM_THEME.intensity)
      : DEFAULT_CUSTOM_THEME.intensity;

  return {
    base,
    colors,
    angle,
    intensity
  };
};

const normalizeAppearancePrefs = (
  raw?: Partial<Record<string, unknown>> | null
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
      typeof raw.messageDensity === 'string' &&
      isMessageDensity(raw.messageDensity)
        ? raw.messageDensity
        : DEFAULT_APPEARANCE_PREFS.messageDensity,
    messageFontSize:
      typeof raw.messageFontSize === 'number'
        ? clampInt(
            raw.messageFontSize,
            12,
            20,
            DEFAULT_APPEARANCE_PREFS.messageFontSize
          )
        : DEFAULT_APPEARANCE_PREFS.messageFontSize,
    messageGroupSpacing:
      typeof raw.messageGroupSpacing === 'number'
        ? clampInt(
            raw.messageGroupSpacing,
            8,
            24,
            DEFAULT_APPEARANCE_PREFS.messageGroupSpacing
          )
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
      isValidCustomAppIcon(raw.customAppIcon)
        ? raw.customAppIcon
        : null,
    customTheme: normalizeCustomTheme(raw.customTheme)
  };
};

const CATEGORY_DIRS: Record<TCosmeticCategory, string> = {
  avatars: COSMETICS_AVATARS_PATH,
  effects: COSMETICS_EFFECTS_PATH,
  nameplates: COSMETICS_NAMEPLATES_PATH,
  badges: COSMETICS_BADGES_PATH
};

const isCosmeticCategory = (value: string): value is TCosmeticCategory =>
  (COSMETIC_CATEGORIES as readonly string[]).includes(value);

const getCosmeticCategoryDir = (category: TCosmeticCategory): string =>
  CATEGORY_DIRS[category];

const isAllowedCosmeticExtension = (fileName: string): boolean => {
  const ext = path.extname(fileName).toLowerCase();

  return (ALLOWED_COSMETIC_EXTENSIONS as readonly string[]).includes(ext);
};

const getCosmeticMimeType = (fileName: string): string | undefined => {
  const ext = path.extname(fileName).toLowerCase();

  return COSMETIC_MIME_TYPES[ext];
};

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a
]);

const validateCosmeticFileSignature = (
  buffer: Buffer,
  extension: string
): boolean => {
  const ext = extension.toLowerCase();

  if (ext === '.gif') {
    if (buffer.length < 6) return false;

    const header = buffer.subarray(0, 6).toString('ascii');

    return header === 'GIF87a' || header === 'GIF89a';
  }

  if (ext === '.png') {
    if (buffer.length < PNG_SIGNATURE.length) return false;

    return buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE);
  }

  if (ext === '.webp') {
    if (buffer.length < 12) return false;

    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }

  return false;
};

const buildCosmeticPublicUrl = (
  category: TCosmeticCategory,
  fileName: string
): string => `/public/cosmetics/${category}/${encodeURIComponent(fileName)}`;

const toCosmeticDisplayName = (fileName: string): string => {
  const ext = path.extname(fileName);
  const stem = ext ? fileName.slice(0, -ext.length) : fileName;
  const formatted = stem.replace(/[-_]+/g, ' ').trim();

  return formatted || fileName;
};

const sanitizeCosmeticFileName = (rawName: string): string | null => {
  const baseName = sanitizeFileName(rawName);

  if (!baseName) return null;

  const cleaned = baseName
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/^\.+/, '')
    .trim();

  if (!cleaned) return null;

  const rawExt = path.extname(cleaned);
  const ext = rawExt.toLowerCase();

  if (!(ALLOWED_COSMETIC_EXTENSIONS as readonly string[]).includes(ext)) {
    return null;
  }

  const stem = cleaned.slice(0, -rawExt.length).trim();

  if (!stem) return null;

  const maxStemLength = 120 - ext.length;
  const boundedStem = stem.slice(0, maxStemLength).trim();

  if (!boundedStem) return null;

  return `${boundedStem}${ext}`;
};

const getUniqueCosmeticFileName = async (
  category: TCosmeticCategory,
  safeFileName: string
): Promise<string> => {
  const dir = getCosmeticCategoryDir(category);
  const ext = path.extname(safeFileName);
  const stem = safeFileName.slice(0, -ext.length);

  let candidate = safeFileName;
  let counter = 2;

  while (true) {
    const candidatePath = path.join(dir, candidate);

    try {
      await fs.access(candidatePath);
      candidate = `${stem}-${counter}${ext}`;
      counter += 1;
    } catch {
      return candidate;
    }
  }
};

const resolveCosmeticFilePath = (
  category: TCosmeticCategory,
  fileName: string
): string | null => {
  if (
    !fileName ||
    fileName === '.' ||
    fileName === '..' ||
    fileName.includes('/') ||
    fileName.includes('\\') ||
    fileName.includes('\0')
  ) {
    return null;
  }

  if (!isAllowedCosmeticExtension(fileName)) {
    return null;
  }

  const dir = path.resolve(getCosmeticCategoryDir(category));
  const resolved = path.resolve(dir, fileName);

  if (!resolved.startsWith(`${dir}${path.sep}`)) {
    return null;
  }

  return resolved;
};

const cosmeticAssetExists = async (
  category: TCosmeticCategory,
  fileName: string
): Promise<boolean> => {
  const filePath = resolveCosmeticFilePath(category, fileName);

  if (!filePath) return false;

  try {
    const stats = await fs.stat(filePath);

    return stats.isFile();
  } catch {
    return false;
  }
};

const listCosmeticAssetsByCategory = async (
  category: TCosmeticCategory
): Promise<TCosmeticAsset[]> => {
  const dir = getCosmeticCategoryDir(category);

  await ensureDir(dir);

  const entries = await fs.readdir(dir, { withFileTypes: true });
  const assets: TCosmeticAsset[] = [];

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!isAllowedCosmeticExtension(entry.name)) continue;

    const filePath = path.join(dir, entry.name);

    try {
      const stats = await fs.stat(filePath);

      if (!stats.isFile()) continue;

      assets.push({
        category,
        fileName: entry.name,
        name: toCosmeticDisplayName(entry.name),
        url: buildCosmeticPublicUrl(category, entry.name),
        size: stats.size,
        updatedAt: Math.floor(stats.mtimeMs)
      });
    } catch {
      // ignore files that disappeared concurrently
    }
  }

  assets.sort((a, b) => a.fileName.localeCompare(b.fileName));

  return assets;
};

const listAllCosmeticAssets = async (): Promise<
  Record<TCosmeticCategory, TCosmeticAsset[]>
> => {
  const [avatars, effects, nameplates, badges] = await Promise.all([
    listCosmeticAssetsByCategory('avatars'),
    listCosmeticAssetsByCategory('effects'),
    listCosmeticAssetsByCategory('nameplates'),
    listCosmeticAssetsByCategory('badges')
  ]);

  return {
    avatars,
    effects,
    nameplates,
    badges
  };
};

type TCosmeticUpdateEvent = {
  userId: number;
  cosmetics: TUserCosmetics;
};

type TCosmeticAssetsChangeEvent = {
  category: TCosmeticCategory;
};

const COSMETICS_UPDATE_EVENT = 'user-cosmetics-update';
const COSMETICS_ASSETS_CHANGE_EVENT = 'cosmetics-assets-change';

const cosmeticsEvents = new EventEmitter();

cosmeticsEvents.setMaxListeners(100);

const publishUserCosmeticsUpdate = (
  userId: number,
  cosmetics: TUserCosmetics
): void => {
  cosmeticsEvents.emit(COSMETICS_UPDATE_EVENT, {
    userId,
    cosmetics
  } satisfies TCosmeticUpdateEvent);
};

const subscribeUserCosmeticsUpdate = (): Observable<
  TCosmeticUpdateEvent,
  unknown
> => {
  return observable((observer) => {
    const listener = (payload: TCosmeticUpdateEvent) => {
      observer.next(payload);
    };

    cosmeticsEvents.on(COSMETICS_UPDATE_EVENT, listener);

    const unsubscribable: Unsubscribable = {
      unsubscribe() {
        cosmeticsEvents.off(COSMETICS_UPDATE_EVENT, listener);
      }
    };

    return unsubscribable;
  });
};

const publishCosmeticsAssetsChange = (category: TCosmeticCategory): void => {
  cosmeticsEvents.emit(COSMETICS_ASSETS_CHANGE_EVENT, {
    category
  } satisfies TCosmeticAssetsChangeEvent);
};

const subscribeCosmeticsAssetsChange = (): Observable<
  TCosmeticAssetsChangeEvent,
  unknown
> => {
  return observable((observer) => {
    const listener = (payload: TCosmeticAssetsChangeEvent) => {
      observer.next(payload);
    };

    cosmeticsEvents.on(COSMETICS_ASSETS_CHANGE_EVENT, listener);

    const unsubscribable: Unsubscribable = {
      unsubscribe() {
        cosmeticsEvents.off(COSMETICS_ASSETS_CHANGE_EVENT, listener);
      }
    };

    return unsubscribable;
  });
};

export {
  ALLOWED_COSMETIC_EXTENSIONS,
  APP_ICON_STYLES,
  buildCosmeticPublicUrl,
  clampInt,
  COSMETIC_CATEGORIES,
  COSMETIC_HEX_COLOR_REGEX,
  COSMETIC_MIME_TYPES,
  cosmeticAssetExists,
  CUSTOM_APP_ICON_DATA_URL_REGEX,
  CUSTOM_THEME_BASES,
  DEFAULT_APPEARANCE_PREFS,
  DEFAULT_CUSTOM_THEME,
  EMPTY_USER_COSMETICS,
  getCosmeticCategoryDir,
  getCosmeticMimeType,
  getUniqueCosmeticFileName,
  isAllowedCosmeticExtension,
  isAppIconStyle,
  isCosmeticCategory,
  isMessageDensity,
  isPresenceStatus,
  isUiColorTheme,
  isUiThemeMode,
  isValidCustomAppIcon,
  isValidHexColor,
  listAllCosmeticAssets,
  listCosmeticAssetsByCategory,
  MAX_AVATAR_ZOOM,
  MAX_COSMETIC_FILE_SIZE,
  MAX_CUSTOM_APP_ICON_LENGTH,
  MAX_CUSTOM_STATUS_EMOJI_LENGTH,
  MAX_CUSTOM_STATUS_LENGTH,
  MAX_EQUIPPED_BADGES,
  MESSAGE_DENSITIES,
  MIN_AVATAR_ZOOM,
  normalizeAppearancePrefs,
  normalizeCustomTheme,
  PRESENCE_STATUSES,
  publishCosmeticsAssetsChange,
  publishUserCosmeticsUpdate,
  resolveCosmeticFilePath,
  sanitizeCosmeticFileName,
  subscribeCosmeticsAssetsChange,
  subscribeUserCosmeticsUpdate,
  toCosmeticDisplayName,
  UI_COLOR_THEMES,
  UI_THEME_MODES,
  validateCosmeticFileSignature
};
export type {
  TAppIconStyle,
  TAppearancePrefs,
  TCosmeticAsset,
  TCosmeticAssetsChangeEvent,
  TCosmeticCategory,
  TCosmeticUpdateEvent,
  TCustomThemeBase,
  TCustomThemeConfig,
  TMessageDensity,
  TPresenceStatus,
  TUiColorTheme,
  TUiThemeMode,
  TUserCosmetics
};

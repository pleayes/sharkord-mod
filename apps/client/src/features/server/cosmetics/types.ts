export const COSMETIC_CATEGORIES = [
  'avatars',
  'effects',
  'nameplates',
  'badges'
] as const;

export type TCosmeticCategory = (typeof COSMETIC_CATEGORIES)[number];

export const PRESENCE_STATUSES = [
  'online',
  'idle',
  'dnd',
  'invisible'
] as const;

export type TPresenceStatus = (typeof PRESENCE_STATUSES)[number];

export const UI_THEME_MODES = [
  'system',
  'light',
  'ash',
  'dark',
  'amoled'
] as const;
export type TUiThemeMode = (typeof UI_THEME_MODES)[number];

export const UI_COLOR_THEMES = [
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
export type TUiColorTheme = (typeof UI_COLOR_THEMES)[number];

export const CUSTOM_THEME_BASES = ['dark', 'light'] as const;
export type TCustomThemeBase = (typeof CUSTOM_THEME_BASES)[number];

export type TCustomThemeConfig = {
  base: TCustomThemeBase;
  colors: string[];
  angle: number;
  intensity: number;
};

export const DEFAULT_CUSTOM_THEME: TCustomThemeConfig = {
  base: 'dark',
  colors: ['#5865f2', '#8b5cf6'],
  angle: 135,
  intensity: 65
};

export const APP_ICON_STYLES = [
  'default',
  'amoled',
  'indigo',
  'emerald',
  'rose',
  'amber'
] as const;
export type TAppIconStyle = (typeof APP_ICON_STYLES)[number];

export const MESSAGE_DENSITIES = ['cozy', 'compact'] as const;
export type TMessageDensity = (typeof MESSAGE_DENSITIES)[number];

export type TAppearancePrefs = {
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

export const DEFAULT_APPEARANCE_PREFS: TAppearancePrefs = {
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

export const MAX_EQUIPPED_BADGES = 5;
export const MAX_COSMETIC_FILE_SIZE = 8 * 1024 * 1024;
export const ALLOWED_COSMETIC_EXTENSIONS = ['.gif', '.png', '.webp'] as const;
export const MAX_CUSTOM_STATUS_LENGTH = 80;
export const MAX_CUSTOM_STATUS_EMOJI_LENGTH = 16;
export const MIN_AVATAR_ZOOM = 100;
export const MAX_AVATAR_ZOOM = 200;

export type TCosmeticAsset = {
  category: TCosmeticCategory;
  fileName: string;
  name: string;
  url: string;
  size: number;
  updatedAt: number;
};

export type TCosmeticAssetsByCategory = Record<
  TCosmeticCategory,
  TCosmeticAsset[]
>;

export type TUserCosmetics = {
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

export type TUserCosmeticsMap = Record<number, TUserCosmetics>;

export const EMPTY_USER_COSMETICS: TUserCosmetics = {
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
  appearancePrefs: {
    ...DEFAULT_APPEARANCE_PREFS,
    customTheme: {
      ...DEFAULT_CUSTOM_THEME,
      colors: [...DEFAULT_CUSTOM_THEME.colors]
    }
  }
};
